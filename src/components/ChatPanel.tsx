import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Bot, User, CreditCard, Sparkles, TrendingDown, MapPin, X, MessageCircle } from "lucide-react";
import { ChatMessage, createSalesAgent, StoreInfo, DiscountRules } from "@/lib/salesAgent";
import { formatNaira, Product } from "@/data/products";
import { supabase } from "@/lib/supabase";

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function generateSessionId(): string {
  return "sess_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function ProductMiniCard({ product }: { product: Product }) {
  return (
    <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
      {product.image ? (
        <img src={product.image} alt={product.name} className="h-12 w-12 rounded-lg object-cover" />
      ) : (
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100">
          <CreditCard className="h-5 w-5 text-slate-400" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-800">{product.name}</p>
        <p className="text-sm font-bold text-emerald-600">{formatNaira(product.price)}</p>
      </div>
    </div>
  );
}

interface ChatPanelProps {
  maxDiscount?: number;
  agentActive?: boolean;
  products?: Product[];
  storeName?: string;
  storeInfo?: StoreInfo;
  discountRules?: DiscountRules | null;
  renterId?: string | null;
  renterEmail?: string | null;
  whatsappNumber?: string | null;
}

export function ChatPanel({
  maxDiscount = 10,
  agentActive = true,
  products: catalog = [],
  storeName = "VendorMind",
  storeInfo,
  discountRules = null,
  renterId = null,
  renterEmail = null,
  whatsappNumber = null,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [checkoutData, setCheckoutData] = useState<{
    productName: string;
    finalPrice: number;
    originalPrice: number;
  } | null>(null);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [whatsappOrderLink, setWhatsappOrderLink] = useState<string | null>(null);

  const effectiveStoreInfo: StoreInfo = storeInfo ?? {
    storeName,
    storeAddress: null,
    deliveryPolicy: null,
  };

  const agentRef = useRef(createSalesAgent(maxDiscount, catalog, effectiveStoreInfo, discountRules));
  const scrollRef = useRef<HTMLDivElement>(null);
  const sessionIdRef = useRef(generateSessionId());

  useEffect(() => {
    agentRef.current = createSalesAgent(maxDiscount, catalog, effectiveStoreInfo, discountRules);
  }, [maxDiscount, catalog, effectiveStoreInfo.storeName, effectiveStoreInfo.storeAddress, effectiveStoreInfo.deliveryPolicy, discountRules]);

  useEffect(() => {
    setMessages([
      {
        id: generateId(),
        role: "agent",
        text: agentActive
          ? `Welcome to ${storeName}! I'm your 24/7 VendorMind automated sales agent. ${
              catalog.length > 0
                ? `We have ${catalog.length} product${catalog.length > 1 ? "s" : ""} in stock. Ask me about any product, request a recommendation, or negotiate a price — I'm here to get you the best deal!`
                : "Our catalog is being updated with new products. Please check back soon!"
            }`
          : "The sales agent is currently offline. Please check back later.",
        timestamp: Date.now(),
      },
    ]);
  }, [agentActive, catalog, storeName]);

  const logMessage = useCallback(
    async (msg: ChatMessage) => {
      const productId = msg.productCard?.productId;
      const product = productId ? catalog.find((p) => p.id === productId) : null;

      await supabase.from("chat_logs").insert({
        session_id: sessionIdRef.current,
        role: msg.role,
        message: msg.text,
        product_name: product?.name ?? msg.paymentButton?.productName ?? null,
        final_price: msg.paymentButton?.finalPrice ?? null,
        original_price: msg.paymentButton?.originalPrice ?? null,
        discount_percent: msg.paymentButton
          ? msg.paymentButton.originalPrice > 0
            ? Math.round(
                ((msg.paymentButton.originalPrice - msg.paymentButton.finalPrice) /
                  msg.paymentButton.originalPrice) *
                  100
              )
            : null
          : null,
      });
    },
    [catalog]
  );

  const logSale = useCallback(
    async (msg: ChatMessage, addr?: string) => {
      if (!msg.paymentButton) return;
      const pb = msg.paymentButton;
      const discountPercent =
        pb.originalPrice > 0
          ? Math.round(((pb.originalPrice - pb.finalPrice) / pb.originalPrice) * 100)
          : 0;

      await supabase.from("sales").insert({
        session_id: sessionIdRef.current,
        product_name: pb.productName,
        original_price: pb.originalPrice,
        discount_percent: discountPercent,
        final_price: pb.finalPrice,
        delivery_address: addr ?? null,
      });
    },
    []
  );

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isTyping || !agentActive) return;

      const userMsg: ChatMessage = {
        id: generateId(),
        role: "user",
        text: trimmed,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setIsTyping(true);
      logMessage(userMsg);

      setTimeout(() => {
        const response = agentRef.current.respond(trimmed);
        if (response.text) {
          const agentMsg: ChatMessage = {
            id: generateId(),
            role: "agent",
            text: response.text,
            timestamp: Date.now(),
            paymentButton: response.paymentButton,
            productCard: response.productCard,
          };
          setMessages((prev) => [...prev, agentMsg]);
          logMessage(agentMsg);
          if (agentMsg.paymentButton) {
            logSale(agentMsg);
          }
        }
        setIsTyping(false);
      }, 600 + Math.random() * 500);
    },
    [isTyping, agentActive, logMessage, logSale]
  );

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (detail) sendMessage(detail);
    };
    window.addEventListener("vendorbot:buy", handler);
    return () => window.removeEventListener("vendorbot:buy", handler);
  }, [sendMessage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleCheckout = (pb: { productName: string; finalPrice: number; originalPrice: number }) => {
    setCheckoutData(pb);
    setOrderPlaced(false);
    setDeliveryAddress("");
    setCustomerName("");
    setCustomerPhone("");
    setWhatsappOrderLink(null);
  };

  const handlePlaceOrder = async () => {
    if (!deliveryAddress.trim()) return;
    setPlacingOrder(true);

    if (checkoutData) {
      const discountPercent =
        checkoutData.originalPrice > 0
          ? Math.round(((checkoutData.originalPrice - checkoutData.finalPrice) / checkoutData.originalPrice) * 100)
          : 0;

      const orderDetails = `Product: ${checkoutData.productName}\nPrice: ${formatNaira(checkoutData.finalPrice)}${discountPercent > 0 ? ` (${discountPercent}% off)` : ""}\nCustomer: ${customerName || "Not provided"}\nPhone: ${customerPhone || "Not provided"}\nDelivery/Pickup: ${deliveryAddress.trim()}`;

      await supabase.from("sales").insert({
        session_id: sessionIdRef.current,
        product_name: checkoutData.productName,
        original_price: checkoutData.originalPrice,
        discount_percent: discountPercent,
        final_price: checkoutData.finalPrice,
        delivery_address: `${customerName ? `Name: ${customerName}, ` : ""}${customerPhone ? `Phone: ${customerPhone}, ` : ""}Address: ${deliveryAddress.trim()}`,
      });

      if (renterEmail) {
        await supabase.from("chat_logs").insert({
          session_id: sessionIdRef.current,
          role: "agent",
          message: `[ORDER NOTIFICATION — Email sent to store owner]\n${orderDetails}`,
          product_name: checkoutData.productName,
          final_price: checkoutData.finalPrice,
          original_price: checkoutData.originalPrice,
          discount_percent: discountPercent,
        });
      }

      await supabase.from("chat_logs").insert({
        session_id: sessionIdRef.current,
        role: "agent",
        message: `Order placed for ${checkoutData.productName} at ${formatNaira(checkoutData.finalPrice)}. Delivery address: ${deliveryAddress.trim()}. The store owner will contact you to confirm delivery.`,
        product_name: checkoutData.productName,
        final_price: checkoutData.finalPrice,
        original_price: checkoutData.originalPrice,
        discount_percent: discountPercent,
      });

      const waMessage = encodeURIComponent(`New Order Alert!\n\n${orderDetails}`);
      setWhatsappOrderLink(whatsappNumber ? `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}?text=${waMessage}` : null);

      setMessages((prev) => [
        ...prev,
        {
          id: generateId(),
          role: "agent",
          text: `Order placed successfully! Here's your summary:\n\n• Product: ${checkoutData.productName}\n• Price: ${formatNaira(checkoutData.finalPrice)}\n• Delivery to: ${deliveryAddress.trim()}\n\nThe store owner will contact you${customerPhone ? ` at ${customerPhone}` : ""} to confirm your delivery. Thank you for your purchase!`,
          timestamp: Date.now(),
        },
      ]);
    }

    setOrderPlaced(true);
    setPlacingOrder(false);
  };

  const quickPrompts =
    catalog.length > 0
      ? [
          `Show me ${catalog[0]?.category ?? "products"}`,
          catalog.length > 1 ? `What's your best ${catalog[1]?.category ?? "item"}?` : "What do you have?",
          catalog[0] ? `Can I get a discount on the ${catalog[0].name}?` : "Any discounts available?",
          "Where is your store located?",
        ]
      : ["What products do you have?", "Where is your store located?"];

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/50">
      {/* Chat Header */}
      <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-4">
        <div className="relative">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-slate-900 ${agentActive ? "bg-emerald-400" : "bg-slate-500"}`} />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-bold text-white">{storeName} Agent</h3>
          <p className="flex items-center gap-1 text-xs text-emerald-400">
            <span className={`inline-block h-1.5 w-1.5 rounded-full ${agentActive ? "animate-pulse bg-emerald-400" : "bg-slate-500"}`} />
            {agentActive ? "Online · Responds instantly" : "Offline"}
          </p>
        </div>
        <Sparkles className="h-5 w-5 text-slate-500" />
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-slate-50 px-4 py-5">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`flex max-w-[85%] gap-2 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
              <div
                className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${
                  msg.role === "user"
                    ? "bg-blue-500"
                    : "bg-gradient-to-br from-emerald-400 to-emerald-600"
                }`}
              >
                {msg.role === "user" ? (
                  <User className="h-4 w-4 text-white" />
                ) : (
                  <Bot className="h-4 w-4 text-white" />
                )}
              </div>
              <div
                className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "rounded-tr-sm bg-blue-500 text-white"
                    : "rounded-tl-sm bg-white text-slate-700 shadow-sm border border-slate-100"
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>

                {msg.productCard &&
                  (() => {
                    const product = catalog.find((p) => p.id === msg.productCard!.productId);
                    return product ? <ProductMiniCard product={product} /> : null;
                  })()}

                {msg.paymentButton && (
                  <div className="mt-3">
                    <div className="mb-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                      <TrendingDown className="h-4 w-4" />
                      {msg.paymentButton.finalPrice < msg.paymentButton.originalPrice ? (
                        <span>
                          You saved{" "}
                          <strong>
                            {formatNaira(msg.paymentButton.originalPrice - msg.paymentButton.finalPrice)}
                          </strong>
                        </span>
                      ) : (
                        <span>Ready to checkout</span>
                      )}
                    </div>
                    <button
                      onClick={() => handleCheckout(msg.paymentButton!)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-4 py-3 text-sm font-bold text-white transition-all hover:from-sky-600 hover:to-blue-700 hover:shadow-lg hover:shadow-blue-500/30 active:scale-[0.98]"
                    >
                      <CreditCard className="h-4 w-4" />
                      Proceed to Pay
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex justify-start">
            <div className="flex gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm bg-white px-4 py-3 shadow-sm border border-slate-100">
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-300 [animation-delay:-0.3s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-300 [animation-delay:-0.15s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-300" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick prompts */}
      {messages.length <= 2 && agentActive && (
        <div className="border-t border-slate-100 bg-white px-4 py-3">
          <p className="mb-2 text-xs font-medium text-slate-400">Quick suggestions:</p>
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => sendMessage(prompt)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition-all hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="border-t border-slate-100 bg-white px-4 py-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={agentActive ? "Type your message..." : "Agent is offline"}
            disabled={!agentActive}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping || !agentActive}
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white transition-all hover:bg-emerald-600 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>

      {/* Checkout overlay */}
      {checkoutData && (
        <div className="absolute inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">Checkout</h3>
              </div>
              <button
                onClick={() => setCheckoutData(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {orderPlaced ? (
              <div className="p-6 text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
                  <TrendingDown className="h-7 w-7 text-emerald-600" />
                </div>
                <p className="text-sm font-bold text-slate-800">Order Placed Successfully!</p>
                <p className="mt-1 text-xs text-slate-500">
                  The store owner has received your order and delivery address. They'll contact you to confirm delivery.
                </p>
                {whatsappOrderLink && (
                  <a
                    href={whatsappOrderLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-green-500 py-2.5 text-sm font-bold text-white transition-all hover:bg-green-600"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Notify store on WhatsApp
                  </a>
                )}
                <button
                  onClick={() => setCheckoutData(null)}
                  className="mt-3 w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-white hover:bg-emerald-600"
                >
                  Done
                </button>
              </div>
            ) : (
              <div className="space-y-3 p-5">
                {/* Order summary */}
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs font-semibold text-slate-500">Order Summary</p>
                  <p className="mt-1 text-sm font-bold text-slate-800">{checkoutData.productName}</p>
                  <p className="text-lg font-extrabold text-emerald-600">{formatNaira(checkoutData.finalPrice)}</p>
                </div>

                {/* Customer details */}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Your Name (optional)</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="John Doe"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Phone Number (optional)</label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="08012345678"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">
                    Delivery Address <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Enter your full delivery address..."
                    rows={3}
                    autoFocus
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:bg-white"
                  />
                </div>

                <button
                  onClick={handlePlaceOrder}
                  disabled={!deliveryAddress.trim() || placingOrder}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 py-3 text-sm font-bold text-white transition-all hover:from-emerald-600 hover:to-emerald-700 disabled:opacity-50"
                >
                  {placingOrder ? "Placing order..." : "Place Order"}
                </button>
                <p className="text-center text-[10px] text-slate-400">
                  Your delivery address will be shared with the store owner for fulfillment.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
