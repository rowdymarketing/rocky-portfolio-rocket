import Warnings from "./warnings";
import { assistantId } from "../assistant-config";

// Shows the "create your assistant" warning until an assistant is configured.
// Used by the OpenAI example pages only; the coffee-shop portal doesn't need it.
export default function AssistantGate({ children }) {
  return (
    <>
      {assistantId ? children : <Warnings />}
      <img className="logo" src="/openai.svg" alt="OpenAI Logo" />
    </>
  );
}
