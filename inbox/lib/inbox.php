<?php
// Builds the inbox straight from Twilio's records (texts, calls, recordings,
// transcripts), so there is no database to set up.

function iso($twilioDate)
{
    return $twilioDate ? gmdate('Y-m-d\TH:i:s\Z', strtotime($twilioDate)) : gmdate('Y-m-d\TH:i:s\Z');
}

function message_item($m, $direction)
{
    $item = [
        'id'        => $m['sid'],
        'kind'      => 'sms',
        'direction' => $direction,
        'customer'  => $direction === 'in' ? $m['from'] : $m['to'],
        'body'      => (string) $m['body'],
        'at'        => iso($m['date_sent'] ?: $m['date_created']),
        'status'    => $m['status'],
    ];
    if ((int) $m['num_media'] > 0) {
        $item['media'] = [];
        try {
            $list = twilio_api('GET', '/Messages/' . $m['sid'] . '/Media.json');
            foreach ($list['media_list'] as $media) {
                $item['media'][] = [
                    'messageSid'  => $m['sid'],
                    'mediaSid'    => $media['sid'],
                    'contentType' => $media['content_type'],
                ];
            }
        } catch (Exception $e) {
        }
    }
    return $item;
}

function load_inbox($customer = null)
{
    $consent = consent_read();
    $shop = cfg('twilio_phone_number');
    $size = $customer ? 500 : 300;
    $items = [];

    $in = ['To' => $shop, 'PageSize' => $size];
    $out = ['From' => $shop, 'PageSize' => $size];
    $callFilter = ['To' => $shop, 'PageSize' => 200];
    if ($customer) {
        $in['From'] = $customer;
        $out['To'] = $customer;
        $callFilter['From'] = $customer;
    }

    foreach (twilio_api('GET', '/Messages.json', $in)['messages'] as $m) {
        if (!is_staff($m['from'])) {
            $items[] = message_item($m, 'in');
        }
    }
    foreach (twilio_api('GET', '/Messages.json', $out)['messages'] as $m) {
        if (!is_staff($m['to'])) { // hide the alert texts sent to staff
            $items[] = message_item($m, 'out');
        }
    }

    // Voicemails: join each incoming call to its recording and transcript.
    $calls = [];
    foreach (twilio_api('GET', '/Calls.json', $callFilter)['calls'] as $c) {
        if ($c['direction'] === 'inbound' && !is_staff($c['from'])
            && !in_array($c['status'], ['queued', 'ringing', 'in-progress'], true)) {
            $calls[] = $c;
        }
    }

    if ($calls) {
        $oldest = gmdate('Y-m-d', strtotime(end($calls)['date_created']));
        $recByCall = [];
        foreach (twilio_api('GET', '/Recordings.json', ['DateCreated>' => $oldest, 'PageSize' => 400])['recordings'] as $r) {
            $recByCall[$r['call_sid']] = $r;
        }
        $textByRec = [];
        foreach (twilio_api('GET', '/Transcriptions.json', ['PageSize' => 400])['transcriptions'] as $t) {
            $textByRec[$t['recording_sid']] = $t;
        }
        // If calls ring staff phones first, answered calls have a completed
        // "child" call. Those aren't missed.
        $answered = [];
        if (cfg('forward_to_numbers') && function_exists('announce_forwarded_calls') && announce_forwarded_calls()) {
            // Only calls a staff member accepted (pressed 1 / said yes).
            $answered = answered_read();
        } elseif (cfg('forward_to_numbers')) {
            $legs = twilio_api('GET', '/Calls.json', ['StartTime>' => $oldest, 'Status' => 'completed', 'PageSize' => 400]);
            foreach ($legs['calls'] as $leg) {
                if (!empty($leg['parent_call_sid'])) {
                    $answered[$leg['parent_call_sid']] = true;
                }
            }
        }

        foreach ($calls as $c) {
            if (isset($recByCall[$c['sid']])) {
                $rec = $recByCall[$c['sid']];
                $t = isset($textByRec[$rec['sid']]) ? $textByRec[$rec['sid']] : null;
                $items[] = [
                    'id'               => $c['sid'],
                    'kind'             => 'voicemail',
                    'direction'        => 'in',
                    'customer'         => $c['from'],
                    'body'             => $t ? (string) $t['transcription_text'] : '',
                    'transcriptStatus' => $t ? $t['status'] : 'pending',
                    'at'               => iso($c['date_created']),
                    'recordingSid'     => $rec['sid'],
                    'duration'         => (int) $rec['duration'],
                    'textConsent'      => isset($consent['calls'][$c['sid']]) ? $consent['calls'][$c['sid']] : null,
                    'askedForText'     => $t && function_exists('transcript_asks_for_text')
                        && transcript_asks_for_text($t['transcription_text']),
                ];
            } elseif (isset($answered[$c['sid']])) {
                $items[] = [
                    'id'        => $c['sid'],
                    'kind'      => 'answered',
                    'direction' => 'event',
                    'customer'  => $c['from'],
                    'body'      => '',
                    'at'        => iso($c['date_created']),
                    'duration'  => (int) $c['duration'],
                ];
            } else {
                $items[] = [
                    'id'        => $c['sid'],
                    'kind'      => 'missed',
                    'direction' => 'in',
                    'customer'  => $c['from'],
                    'body'      => '',
                    'at'        => iso($c['date_created']),
                ];
            }
        }
    }

    // Calls staff made from the inbox's Call button (the leg to the customer).
    $outFilter = ['From' => $shop, 'PageSize' => 200];
    if ($customer) {
        $outFilter['To'] = $customer;
    }
    foreach (twilio_api('GET', '/Calls.json', $outFilter)['calls'] as $c) {
        if ($c['direction'] !== 'outbound-dial' || is_staff($c['to'])
            || in_array($c['status'], ['queued', 'ringing', 'in-progress'], true)) {
            continue;
        }
        $items[] = [
            'id'        => $c['sid'],
            'kind'      => 'call',
            'direction' => 'out',
            'customer'  => $c['to'],
            'body'      => '',
            'at'        => iso($c['date_created']),
            'status'    => $c['status'],
            'duration'  => (int) $c['duration'],
        ];
    }

    usort($items, function ($a, $b) {
        return strcmp($a['at'], $b['at']);
    });
    return $items;
}
