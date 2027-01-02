import EasyBot from "./EasyBot";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Sparkles,
  ArrowUp,
  X,
  ArrowUpRight,
  RotateCcw,
  Tag,
  ShoppingBag,
  Gift,
  LoaderCircle,
} from "lucide-react";
import { accountRequest } from "../../services/accountRequest";
import { catalogArt } from "../../components/common/catalogArt";
import StoreArt from "../../components/common/StoreArt";
import "./assistant.css";

const ideas = [
  [
    Tag,
    "Find value under ₹2,000",
    "Which products under ₹2,000 are in stock? Include their prices.",
  ],
  [
    ShoppingBag,
    "Compare two products",
    "Compare two in-stock products from different categories. What is each good for?",
  ],
  [
    Gift,
    "Pick a gift",
    "Suggest an in-stock gift for a student under ₹1,500. Explain your pick.",
  ],
];

function Answer({ text, products, view }) {
  const matches = products
    .filter(
      (p) =>
        p.name?.trim().length > 2 &&
        text.toLowerCase().includes(p.name.trim().toLowerCase()),
    )
    .slice(0, 3);
  return (
    <div className="sai-reply">
      <span className="sai-by">
        <Sparkles size={15} /> ShopEase AI
      </span>
      <p>
        {text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/^\s*[*-]\s+/gm, "• ")}
      </p>
      {matches.map((p) => {
        const art = catalogArt(p.name, p.category?.name, p.id);
        return (
          <button
            type="button"
            className="sai-item"
            key={p.id}
            onClick={() => view(p)}
          >
            <span className="sai-photo" style={art.tint}>
              <StoreArt art={art} src={p.imageUrl} width="100%" />
            </span>
            <span>
              <strong>{p.name}</strong>
              <small>
                {p.price?.toLocaleString("en-IN", {
                  style: "currency",
                  currency: "INR",
                  maximumFractionDigits: 2,
                  minimumFractionDigits: 0,
                })}{" "}
                · {p.stockQuantity > 0 ? "In stock" : "Out of stock"}
              </small>
            </span>
            <ArrowUpRight size={17} />
          </button>
        );
      })}
    </div>
  );
}

export default function ShoppingAssistant({ shopping, products, hidden }) {
  const { token, open, expire } = shopping;
  const [history, setHistory] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);
  const dialog = useRef(null);
  const feed = useRef(null);
  const field = useRef(null);
  const lock = useRef(false);

  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [history, busy, error]);

  function show() {
    dialog.current.showModal();
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }
  function close() {
    dialog.current.close();
  }
  function signIn() {
    close();
    if (expired) expire();
    else open("login");
  }
  function view(product) {
    close();
    open(product);
  }
  function clear() {
    setHistory([]);
    setDraft("");
    setError("");
    field.current?.focus();
  }

  async function send() {
    const message = draft.trim();
    if (!token || lock.current || !message || expired) return;
    if (
      /\b(?:password|otp|passcode|bearer|api[ -]?key)\b|\S+@\S+\.\S+|(?:\d[ -]?){10,}/i.test(
        message,
      )
    ) {
      setError("Remove personal or sign-in details before sending.");
      return;
    }
    lock.current = true;
    setBusy(true);
    setDraft("");
    setError("");
    setHistory((previous) => [...previous.slice(-9), { question: message }]);
    try {
      const result = await accountRequest("/ai/chat", token, { message });
      if (typeof result?.answer !== "string" || !result.answer.trim())
        throw new Error();
      setHistory((previous) => [
        ...previous.slice(0, -1),
        { question: message, answer: result.answer.trim() },
      ]);
    } catch (e) {
      setHistory((previous) => previous.slice(0, -1));
      setDraft(message);
      if (e.status === 401) {
        setExpired(true);
        setError("Your session expired. Sign in again.");
      } else if (e.status === 429)
        setError("Chat limit reached. Please try again in 15 minutes.");
      else if (e.status === 400)
        setError("Please check your question and try again.");
      else
        setError(
          "The assistant is unavailable. Try again shortly or keep shopping.",
        );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      {!hidden && (
        <button
          className="easy-launch" title="Ask ShopEase AI"
          type="button"
          onClick={show}
          aria-label="Ask ShopEase AI"
          aria-haspopup="dialog"
        >
          <EasyBot />
          <span className="easy-label">Ask AI</span>
        </button>
      )}
      {createPortal(
        <dialog
          ref={dialog}
          className="sai"
          aria-labelledby="sai-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="sai-frame">
            <div className="sai-head">
              <span className="sai-mark">
                <EasyBot />
              </span>
              <div>
                <h2 id="sai-title">ShopEase AI</h2>
                <small>Shopping assistant</small>
              </div>
              {!!history.length && (
                <button
                  type="button"
                  aria-label="Clear chat"
                  title="Clear chat"
                  disabled={busy}
                  onClick={clear}
                >
                  <RotateCcw size={18} />
                </button>
              )}
              <button
                type="button"
                aria-label="Close assistant"
                onClick={close}
              >
                <X size={22} />
              </button>
            </div>
            <div
              className="sai-feed"
              ref={feed}
              role="log"
              aria-label="Shopping conversation"
              aria-live="polite"
            >
              {!history.length && (
                <div className="sai-start">
                  <div className="sai-hero">
                    <h3>
                      What are you
                      <br />
                      shopping for?
                    </h3>
                    <p>Find a deal, compare products or choose a gift.</p>
                  </div>
                  {token && (
                    <>
                      <strong className="sai-label">Try a question</strong>
                      {ideas.map(([Icon, label, question]) => (
                        <button
                          type="button"
                          className="sai-idea"
                          key={label}
                          onClick={() => {
                            setDraft(question);
                            setError("");
                            field.current?.focus();
                          }}
                        >
                          <Icon size={18} />
                          {label}
                          <ArrowUpRight size={16} />
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}
              {history.map(({ question, answer }, i) => (
                <div className="sai-turn" key={i}>
                  <p className="sai-ask">{question}</p>
                  {answer && (
                    <Answer text={answer} products={products} view={view} />
                  )}
                </div>
              ))}
              {busy && (
                <div className="sai-wait" role="status">
                  <LoaderCircle size={17} /> Checking the catalogue…
                </div>
              )}
              {error && (
                <p className="sai-error" role="alert">
                  {error}
                </p>
              )}
            </div>
            <div className="sai-bottom">
              {!token || expired ? (
                <button type="button" className="sai-login" onClick={signIn}>
                  Sign in to chat <ArrowUpRight size={18} />
                </button>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    send();
                  }}
                >
                  <textarea
                    rows={2}
                    ref={field}
                    readOnly={busy}
                    maxLength={500}
                    aria-label="Shopping question"
                    placeholder="Ask about a product or budget…"
                    value={draft}
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        !e.shiftKey &&
                        !e.nativeEvent.isComposing
                      ) {
                        e.preventDefault();
                        send();
                      }
                    }}
                    onChange={(e) => {
                      setDraft(e.target.value);
                      setError("");
                    }}
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    disabled={busy || !draft.trim()}
                  >
                    <ArrowUp size={22} />
                  </button>
                </form>
              )}
              <small>
                Sent to Gemini. Leave out private details.
                <br />
                Each question stands alone. Check prices before buying.
              </small>
            </div>
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
