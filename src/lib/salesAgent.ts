import { Product, formatNaira } from "../data/products";

export interface ChatMessage {
  id: string;
  role: "agent" | "user";
  text: string;
  timestamp: number;
  paymentButton?: {
    productName: string;
    finalPrice: number;
    originalPrice: number;
  };
  productCard?: {
    productId: string;
  };
}

interface NegotiationState {
  productId: string | null;
  discountPercent: number;
  dealClosed: boolean;
}

function findProduct(text: string, catalog: Product[]): Product | null {
  const lower = text.toLowerCase();
  return (
    catalog.find((p) => {
      const nameLower = p.name.toLowerCase();
      const words = nameLower.split(" ").filter((w) => w.length > 2);
      return words.some((w) => lower.includes(w)) || lower.includes(p.id);
    }) || null
  );
}

function getProductById(id: string, catalog: Product[]): Product | null {
  return catalog.find((p) => p.id === id) || null;
}

interface AgentResponse {
  text: string;
  paymentButton?: ChatMessage["paymentButton"];
  productCard?: { productId: string };
}

export interface DiscountRules {
  maxDiscountPercent: number;
  promoCode: string | null;
  promoDiscountPercent: number;
  minOrderValue: number;
  bulkDiscountThreshold: number;
  bulkDiscountPercent: number;
  studentDiscountPercent: number;
}

export interface StoreInfo {
  storeName: string;
  storeAddress: string | null;
  deliveryPolicy: string | null;
}

export function createSalesAgent(
  maxDiscount = 10,
  catalog: Product[] = [],
  storeInfo: StoreInfo = { storeName: "VendorMind", storeAddress: null, deliveryPolicy: null },
  discountRules: DiscountRules | null = null,
) {
  const MAX_DISCOUNT = discountRules?.maxDiscountPercent ?? maxDiscount;
  const PROMO_CODE = discountRules?.promoCode ?? null;
  const PROMO_DISCOUNT = discountRules?.promoDiscountPercent ?? 0;
  const MIN_ORDER_VALUE = discountRules?.minOrderValue ?? 0;
  const BULK_THRESHOLD = discountRules?.bulkDiscountThreshold ?? 0;
  const BULK_DISCOUNT = discountRules?.bulkDiscountPercent ?? 0;
  const STUDENT_DISCOUNT = discountRules?.studentDiscountPercent ?? 0;
  const PRODUCTS = catalog;
  const STORE = storeInfo;
  const state: NegotiationState = {
    productId: null,
    discountPercent: 0,
    dealClosed: false,
  };

  function getDiscountedPrice(product: Product): number {
    return Math.round(product.price * (1 - state.discountPercent / 100));
  }

  function generateGreeting(): AgentResponse {
    if (PRODUCTS.length === 0) {
      return {
        text: `Hey there, welcome to ${STORE.storeName}! Our shelves are being restocked right now, but check back shortly — we'll have some great products for you soon!`,
      };
    }
    const categories = [...new Set(PRODUCTS.map((p) => p.category))];
    return {
      text: `Hey, welcome to ${STORE.storeName}! I'm here to help you find exactly what you need. We've got ${categories.join(", ")} in stock right now. Feel free to ask me about any product, or if you're looking for a recommendation, just tell me what you're after!`,
    };
  }

  function handleProductInfo(product: Product): AgentResponse {
    state.productId = product.id;
    state.discountPercent = 0;
    state.dealClosed = false;
    return {
      text: `So the ${product.name} goes for ${formatNaira(product.price)}.\n\n${product.description}\n\nIt comes with ${product.specs.join(", ")}. We've got ${product.stock} in stock right now. Would you like to grab it, or were you hoping to negotiate the price a bit?`,
      productCard: { productId: product.id },
    };
  }

  type UseCase = "coding" | "gaming" | "design" | "battery" | "budget" | "general";

  function detectUseCase(lower: string): UseCase {
    if (lower.includes("coding") || lower.includes("programming") || lower.includes("developer") || lower.includes("software development") || lower.includes("code") || lower.includes("compiler")) return "coding";
    if (lower.includes("gaming") || lower.includes("game") || lower.includes("games") || lower.includes("gpu") || lower.includes("graphics card")) return "gaming";
    if (lower.includes("design") || lower.includes("graphic") || lower.includes("video editing") || lower.includes("photo editing") || lower.includes("render") || lower.includes("creative") || lower.includes("photoshop") || lower.includes("adobe")) return "design";
    if (lower.includes("battery") || lower.includes("long lasting") || lower.includes("portable") || lower.includes("lightweight") || lower.includes("travel") || lower.includes("student") || lower.includes("school") || lower.includes("university")) return "battery";
    const budgetMatch = lower.match(/₦?\s*(\d[\d,]*)/);
    if (budgetMatch || lower.includes("budget") || lower.includes("affordable") || lower.includes("cheap") || lower.includes("cheapest") || lower.includes("tight") || lower.includes("economical")) return "budget";
    return "general";
  }

  function scoreProductForUseCase(product: Product, useCase: UseCase, budget?: number): number {
    const specsLower = product.specs.join(" ").toLowerCase();
    const descLower = product.description.toLowerCase();
    const combined = `${specsLower} ${descLower}`;
    let score = 0;

    if (budget && product.price <= budget) score += (budget - product.price) / budget * 30;
    if (budget && product.price > budget) score -= 100;

    switch (useCase) {
      case "coding":
        if (/i[579]/.test(combined)) score += 30;
        if (/ryzen [579]/.test(combined)) score += 28;
        if (/m[123]/.test(combined) || /apple m/.test(combined)) score += 25;
        if (combined.includes("16gb")) score += 25;
        if (combined.includes("8gb")) score += 12;
        if (combined.includes("ssd")) score += 15;
        if (product.category.toLowerCase().includes("laptop") || product.category.toLowerCase().includes("computer")) score += 10;
        break;
      case "gaming":
        if (/i[579]/.test(combined) || /ryzen [579]/.test(combined)) score += 25;
        if (combined.includes("16gb") || combined.includes("32gb")) score += 25;
        if (combined.includes("rtx") || combined.includes("gtx") || combined.includes("radeon") || combined.includes("dedicated")) score += 35;
        if (combined.includes("ssd")) score += 10;
        if (combined.includes("144hz") || combined.includes("120hz") || combined.includes("refresh")) score += 15;
        if (product.category.toLowerCase().includes("laptop")) score += 10;
        break;
      case "design":
        if (combined.includes("retina") || combined.includes("4k") || combined.includes("oled") || combined.includes("amoled")) score += 25;
        if (/m[123]/.test(combined) || /apple m/.test(combined)) score += 30;
        if (/i[579]/.test(combined) || /ryzen [579]/.test(combined)) score += 22;
        if (combined.includes("16gb") || combined.includes("32gb")) score += 25;
        if (combined.includes("ssd")) score += 12;
        if (product.category.toLowerCase().includes("laptop")) score += 10;
        break;
      case "battery":
        if (combined.includes("18 hour") || combined.includes("18-hour") || combined.includes("20 hour") || combined.includes("long battery") || combined.includes("all-day")) score += 35;
        if (/m[123]/.test(combined) || /apple m/.test(combined)) score += 25;
        if (combined.includes("lightweight") || combined.includes("ultra-thin") || combined.includes("ultrabook") || combined.includes("portable")) score += 20;
        if (combined.includes("ssd")) score += 8;
        break;
      case "budget":
        score += (500000 - product.price) / 500000 * 40;
        break;
      case "general":
        score += 10;
        if (/i[579]/.test(combined) || /m[123]/.test(combined)) score += 10;
        if (combined.includes("16gb") || combined.includes("8gb")) score += 8;
        break;
    }
    return score;
  }

  function applyActiveDiscount(product: Product): { hasDiscount: boolean; discountPercent: number; finalPrice: number } {
    if (PROMO_CODE && PROMO_DISCOUNT > 0 && PROMO_DISCOUNT <= MAX_DISCOUNT) {
      return { hasDiscount: true, discountPercent: PROMO_DISCOUNT, finalPrice: Math.round(product.price * (1 - PROMO_DISCOUNT / 100)) };
    }
    if (STUDENT_DISCOUNT > 0 && STUDENT_DISCOUNT <= MAX_DISCOUNT) {
      return { hasDiscount: true, discountPercent: STUDENT_DISCOUNT, finalPrice: Math.round(product.price * (1 - STUDENT_DISCOUNT / 100)) };
    }
    if (MAX_DISCOUNT > 0) {
      return { hasDiscount: true, discountPercent: MAX_DISCOUNT, finalPrice: Math.round(product.price * (1 - MAX_DISCOUNT / 100)) };
    }
    return { hasDiscount: false, discountPercent: 0, finalPrice: product.price };
  }

  function priceLine(product: Product): string {
    const disc = applyActiveDiscount(product);
    if (disc.hasDiscount && disc.finalPrice < product.price) {
      return `It normally goes for ${formatNaira(product.price)}, but with our current discount I can give it to you today for ${formatNaira(disc.finalPrice)}!`;
    }
    return `It's priced at ${formatNaira(product.price)}.`;
  }

  function recommendByUseCase(text: string, useCase: UseCase): AgentResponse {
    if (PRODUCTS.length === 0) {
      return { text: "Our catalog is being restocked right now — check back shortly and I'll find the perfect match for you!" };
    }

    const lower = text.toLowerCase();
    const budgetMatch = lower.match(/₦?\s*(\d[\d,]*)/);
    const budget = budgetMatch ? parseInt(budgetMatch[1].replace(/,/g, "")) : undefined;

    const scored = PRODUCTS
      .map((p) => ({ product: p, score: scoreProductForUseCase(p, useCase, budget) }))
      .filter((s) => s.score > -100)
      .sort((a, b) => b.score - a.score);

    if (scored.length === 0) {
      const cheapest = [...PRODUCTS].sort((a, b) => a.price - b.price)[0];
      return {
        text: `I couldn't find something within that budget, but our most affordable option is the ${cheapest.name} at ${formatNaira(cheapest.price)}. Would you like me to tell you more about it, or should I see what kind of deal we can work out?`,
        productCard: { productId: cheapest.id },
      };
    }

    const best = scored[0].product;
    state.productId = best.id;

    const introMap: Record<UseCase, string> = {
      coding: "For coding and software development, you'll want something with a reliable processor and enough memory to handle compilers and multitasking smoothly.",
      gaming: "For gaming, it's all about a strong processor, dedicated graphics, and enough RAM to keep things running smoothly at high frame rates.",
      design: "For graphic design and creative work, you need a vibrant display, plenty of RAM for large files, and a processor that can handle rendering without breaking a sweat.",
      battery: "If battery life and portability are what matter most, you'll want something lightweight with efficient power management that lasts all day.",
      budget: "If you're working with a budget, I want to get you the absolute best value for your money.",
      general: "Let me find the best fit for what you're after.",
    };

    const reasonMap: Record<UseCase, string> = {
      coding: `It's got ${best.specs.join(", ")}, which means it'll handle heavy programming environments and multitasking without breaking a sweat. Honestly, it's built for exactly the kind of work you're describing.`,
      gaming: `It packs ${best.specs.join(", ")}, so it'll handle modern games at solid frame rates without stuttering. This is the kind of machine that'll keep up with you.`,
      design: `With ${best.specs.join(", ")}, it'll handle color-accurate work, large design files, and rendering smoothly. It's exactly what a creative workflow needs.`,
      battery: `It comes with ${best.specs.join(", ")}, and the battery life is excellent for long days away from a charger. Light enough to carry around all day too.`,
      budget: `It offers ${best.specs.join(", ")} — honestly, for this price point, you're getting serious value. It'll handle everyday tasks without any issues.`,
      general: `It comes with ${best.specs.join(", ")}, which makes it a solid all-rounder for what you need.`,
    };

    let response = `${introMap[useCase]}\n\nI highly recommend the ${best.name}. ${reasonMap[useCase]}\n\n${priceLine(best)}`;

    const alternatives = scored.slice(1, 3).filter((s) => s.score > 0).map((s) => s.product);
    if (alternatives.length > 0) {
      if (alternatives.length === 1) {
        const alt = alternatives[0];
        const altDisc = applyActiveDiscount(alt);
        const altPrice = altDisc.hasDiscount && altDisc.finalPrice < alt.price ? formatNaira(altDisc.finalPrice) : formatNaira(alt.price);
        response += `\n\nWe also have the ${alt.name} for ${altPrice} if you're working with a tighter budget.`;
      } else {
        const altLines = alternatives.map((alt) => {
          const altDisc = applyActiveDiscount(alt);
          const altPrice = altDisc.hasDiscount && altDisc.finalPrice < alt.price ? formatNaira(altDisc.finalPrice) : formatNaira(alt.price);
          return `the ${alt.name} for ${altPrice}`;
        });
        response += `\n\nWe also have ${altLines.join(" and ")} if you'd like to compare.`;
      }
    }

    const closings = [
      "Would you like me to reserve this unit for you, or check its delivery details?",
      "Want me to pull up the full specs for you, or shall we talk about the price?",
      "Should I go ahead and set this aside for you, or would you like to negotiate a bit on the price?",
      "Would you like to know more about the specs, or are you ready to make it yours?",
    ];
    response += `\n\n${closings[Math.floor(Math.random() * closings.length)]}`;

    return { text: response, productCard: { productId: best.id } };
  }

  function handleRecommendation(text: string): AgentResponse {
    if (PRODUCTS.length === 0) {
      return { text: "Our catalog is being restocked right now — check back shortly and I'll find the perfect match for you!" };
    }

    const lower = text.toLowerCase();
    const useCase = detectUseCase(lower);

    const categories = [...new Set(PRODUCTS.map((p) => p.category))];
    const matchedCategory = categories.find((c) => lower.includes(c.toLowerCase()));

    if (matchedCategory && useCase === "general") {
      const catProducts = PRODUCTS.filter((p) => p.category === matchedCategory);
      const sorted = [...catProducts].sort((a, b) => b.price - a.price);
      const best = sorted[0];
      state.productId = best.id;
      let response = `If you're looking at ${matchedCategory.toLowerCase()}, I'd point you straight to the ${best.name}. ${best.description} ${priceLine(best)}`;
      if (sorted.length > 1) {
        const alt = sorted[1];
        response += `\n\nWe also carry the ${alt.name} at ${formatNaira(alt.price)} if you want a more budget-friendly option.`;
      }
      response += `\n\nWould you like me to share the full specs, or shall we talk about the price?`;
      return { text: response, productCard: { productId: best.id } };
    }

    if (lower.includes("phone") || lower.includes("smartphone") || lower.includes("mobile")) {
      const phones = PRODUCTS.filter((p) => p.category.toLowerCase().includes("phone"));
      if (phones.length > 0) {
        const best = [...phones].sort((a, b) => b.price - a.price)[0];
        state.productId = best.id;
        return {
          text: `For phones, the ${best.name} is our standout pick. ${best.description} ${priceLine(best)}\n\nWould you like the full spec breakdown, or should we talk about getting you a good deal on it?`,
          productCard: { productId: best.id },
        };
      }
    }

    if (lower.includes("audio") || lower.includes("earbuds") || lower.includes("headphone") || lower.includes("music")) {
      const audio = PRODUCTS.filter((p) => p.category.toLowerCase().includes("audio"));
      if (audio.length > 0) {
        const best = [...audio].sort((a, b) => b.price - a.price)[0];
        state.productId = best.id;
        return {
          text: `If you're after audio gear, the ${best.name} is what I'd go for. ${best.description} ${priceLine(best)}\n\nWant me to tell you more about it, or are you ready to grab it?`,
          productCard: { productId: best.id },
        };
      }
    }

    return recommendByUseCase(text, useCase);
  }

  function handleNegotiation(text: string): AgentResponse {
    const lower = text.toLowerCase();

    if (!state.productId) {
      const product = findProduct(text, PRODUCTS);
      if (product) {
        state.productId = product.id;
      } else {
        const lead = MAX_DISCOUNT > 0 ? ` I can do up to ${MAX_DISCOUNT}% off if the price is right.` : "";
        return {
          text: `Honestly, I'd love to sort you out with a good deal! Which product are you eyeing?${lead}`,
        };
      }
    }

    const product = getProductById(state.productId, PRODUCTS);
    if (!product) {
      state.productId = null;
      return { text: "Hmm, I'm not quite sure which item you mean. Could you point me to the one you're interested in?" };
    }

    if (state.dealClosed) {
      return {
        text: `Like I mentioned, we've settled on ${formatNaira(getDiscountedPrice(product))} for the ${product.name}. Just hit that "Proceed to Pay" button and I'll get it wrapped up for you!`,
        paymentButton: {
          productName: product.name,
          finalPrice: getDiscountedPrice(product),
          originalPrice: product.price,
        },
      };
    }

    const percentMatch = text.match(/(\d+)\s*%/);
    const percentOff = percentMatch ? parseInt(percentMatch[1]) : null;

    const priceMatch = text.match(/₦?\s*(\d[\d,]*)/);
    const requestedPrice = priceMatch ? parseInt(priceMatch[1].replace(/,/g, "")) : null;

    let requestedDiscount = 0;

    if (percentOff !== null) {
      requestedDiscount = percentOff;
    } else if (requestedPrice !== null && requestedPrice < product.price) {
      requestedDiscount = ((product.price - requestedPrice) / product.price) * 100;
    }

    if (lower.includes("half") || lower.includes("50%")) {
      return {
        text: `Ah, I hear you, but going half price would be tough for me — the best I can realistically do is ${MAX_DISCOUNT}% off. That puts the ${product.name} at ${formatNaira(Math.round(product.price * (1 - MAX_DISCOUNT / 100)))}. It's a genuinely fair price for what you're getting. What do you think — shall we go with that?`,
      };
    }

    const promoMatched = PROMO_CODE && lower.includes(PROMO_CODE.toLowerCase());
    const isStudent = lower.includes("student") || lower.includes("school") || lower.includes("university");
    const isBulk = lower.includes("bulk") || lower.includes("multiple") || lower.includes("wholesale") || lower.includes("two") || lower.includes("several");

    if (promoMatched && PROMO_DISCOUNT > 0 && PROMO_DISCOUNT <= MAX_DISCOUNT) {
      state.discountPercent = PROMO_DISCOUNT;
      state.dealClosed = true;
      const newPrice = getDiscountedPrice(product);
      return {
        text: `Oh nice, you've got the promo code ${PROMO_CODE}! That gets you ${PROMO_DISCOUNT}% off the ${product.name}, so it comes down to ${formatNaira(newPrice)} from ${formatNaira(product.price)}. That's a solid saving right there! Go ahead and pay whenever you're ready.`,
        paymentButton: { productName: product.name, finalPrice: newPrice, originalPrice: product.price },
        productCard: { productId: product.id },
      };
    }

    if (isStudent && STUDENT_DISCOUNT > 0 && STUDENT_DISCOUNT <= MAX_DISCOUNT) {
      state.discountPercent = STUDENT_DISCOUNT;
      state.dealClosed = true;
      const newPrice = getDiscountedPrice(product);
      return {
        text: `A student? I've got you covered! We offer ${STUDENT_DISCOUNT}% off for students on the ${product.name}. That brings it down to ${formatNaira(newPrice)} from ${formatNaira(product.price)}. Just show your student ID when you pick it up. Shall we lock that in?`,
        paymentButton: { productName: product.name, finalPrice: newPrice, originalPrice: product.price },
        productCard: { productId: product.id },
      };
    }

    if (isBulk && BULK_DISCOUNT > 0 && BULK_THRESHOLD > 0 && BULK_DISCOUNT <= MAX_DISCOUNT) {
      state.discountPercent = BULK_DISCOUNT;
      state.dealClosed = true;
      const newPrice = getDiscountedPrice(product);
      return {
        text: `Since you're buying ${BULK_THRESHOLD} or more, I can give you our bulk rate — ${BULK_DISCOUNT}% off! That brings the ${product.name} down to ${formatNaira(newPrice)} each from ${formatNaira(product.price)}. Pretty good deal for stocking up, right? Let me know and I'll get it sorted.`,
        paymentButton: { productName: product.name, finalPrice: newPrice, originalPrice: product.price },
        productCard: { productId: product.id },
      };
    }

    if (lower.includes("last price") || lower.includes("best price") || lower.includes("final price")) {
      state.discountPercent = MAX_DISCOUNT;
      const maxPrice = getDiscountedPrice(product);
      return {
        text: `Okay, you drive a hard bargain! My absolute last price on the ${product.name} is ${formatNaira(maxPrice)} — that's the full ${MAX_DISCOUNT}% off I can give. I really can't go lower than that, but it's a great deal. Shall we close it at that?`,
        productCard: { productId: product.id },
      };
    }

    if (requestedDiscount <= 0) {
      if (state.discountPercent === 0) {
        const opener = Math.min(5, MAX_DISCOUNT);
        if (opener === 0) {
          return {
            text: `I'd love to help, but I'm afraid we don't offer discounts on the ${product.name} — the price is ${formatNaira(product.price)}, and that's already our best price. Would you still like to go ahead with it?`,
            productCard: { productId: product.id },
          };
        }
        state.discountPercent = opener;
        const newPrice = getDiscountedPrice(product);
        return {
          text: `Tell you what — since you're buying today, I can give you ${opener}% off the ${product.name}. That brings it down to ${formatNaira(newPrice)} from ${formatNaira(product.price)}. Not bad, right? Want me to knock a bit more off, or are we good at this price?`,
          productCard: { productId: product.id },
        };
      }
      const currentPrice = getDiscountedPrice(product);
      return {
        text: `So right now we're at ${formatNaira(currentPrice)} — that's ${state.discountPercent}% off. I can push it up to ${MAX_DISCOUNT}% if you'd like a bit more off. What works for you?`,
      };
    }

    if (requestedDiscount <= MAX_DISCOUNT) {
      state.discountPercent = Math.ceil(requestedDiscount);
      const newPrice = getDiscountedPrice(product);
      state.dealClosed = true;
      return {
        text: `You know what, that's fair — I can do ${state.discountPercent}% off the ${product.name}. So you're looking at ${formatNaira(newPrice)} instead of ${formatNaira(product.price)}. I think that's a great price for what you're getting. Go ahead and hit the pay button and I'll get it all sorted!`,
        paymentButton: { productName: product.name, finalPrice: newPrice, originalPrice: product.price },
        productCard: { productId: product.id },
      };
    }

    state.discountPercent = MAX_DISCOUNT;
    const maxPrice = getDiscountedPrice(product);
    return {
      text: `I really wish I could, but ${requestedDiscount ? Math.ceil(requestedDiscount) : "that"}% is beyond what I can offer. The most I can do is ${MAX_DISCOUNT}% off, which puts the ${product.name} at ${formatNaira(maxPrice)} from ${formatNaira(product.price)}. That's genuinely the best I can do — and honestly, it's a solid price. Shall we go with it?`,
      productCard: { productId: product.id },
    };
  }

  function handlePurchase(text: string): AgentResponse {
    const lower = text.toLowerCase();

    if (lower.includes("buy") || lower.includes("pay") || lower.includes("purchase") || lower.includes("proceed") || lower.includes("take it") || lower.includes("deal")) {
      if (!state.productId) {
        const product = findProduct(text, PRODUCTS);
        if (product) state.productId = product.id;
      }

      const product = state.productId ? getProductById(state.productId, PRODUCTS) : null;
      if (!product) {
        return { text: "Which one would you like to go for? Take a look at what we've got and let me know!" };
      }

      if (state.discountPercent === 0) {
        state.dealClosed = true;
        return {
          text: `Great choice! The ${product.name} is ${formatNaira(product.price)}. Just hit the button below and we'll get your order going!`,
          paymentButton: {
            productName: product.name,
            finalPrice: product.price,
            originalPrice: product.price,
          },
        };
      }

      const finalPrice = getDiscountedPrice(product);
      state.dealClosed = true;
      return {
        text: `Perfect! So that's the ${product.name} at ${formatNaira(finalPrice)} — ${state.discountPercent}% off the original ${formatNaira(product.price)}. Go ahead and pay below and I'll get everything sorted for you!`,
        paymentButton: {
          productName: product.name,
          finalPrice,
          originalPrice: product.price,
        },
      };
    }

    return { text: "" };
  }

  function detectIntent(text: string): "greeting" | "product_info" | "recommendation" | "negotiation" | "purchase" | "address" | "delivery" | "general" {
    const lower = text.toLowerCase().trim();

    if (lower.length === 0) return "general";

    if (/^(hi|hello|hey|good (morning|afternoon|evening)|greetings|how are you)/.test(lower)) {
      return "greeting";
    }

    if (
      lower.includes("address") ||
      lower.includes("location") ||
      lower.includes("where are you") ||
      lower.includes("where is the store") ||
      lower.includes("shop address") ||
      lower.includes("store address") ||
      lower.includes("pickup") ||
      lower.includes("pick up") ||
      lower.includes("physical store") ||
      lower.includes("where can i find")
    ) {
      return "address";
    }

    if (
      lower.includes("delivery") ||
      lower.includes("shipping") ||
      lower.includes("deliver to") ||
      lower.includes("ship to") ||
      lower.includes("how long does delivery") ||
      lower.includes("return policy") ||
      lower.includes("delivery policy")
    ) {
      return "delivery";
    }

    if (
      lower.includes("discount") ||
      lower.includes("negotiate") ||
      lower.includes("cheaper") ||
      lower.includes("lower price") ||
      lower.includes("reduce") ||
      lower.includes("best price") ||
      lower.includes("last price") ||
      (lower.includes("how much") && lower.includes("off")) ||
      (lower.includes("₦") && lower.match(/\d/) && !lower.includes("buy")) ||
      (lower.includes("percent") || lower.includes("%")) ||
      lower.includes("too expensive") ||
      lower.includes("can you do") ||
      lower.includes("abeg") ||
      lower.includes("bring it down") ||
      lower.includes("cut the price")
    ) {
      return "negotiation";
    }

    if (
      lower.includes("buy") ||
      lower.includes("pay") ||
      lower.includes("purchase") ||
      lower.includes("proceed") ||
      lower.includes("take it") ||
      lower.includes("i want it") ||
      lower.includes("i'll take") ||
      lower.includes("order")
    ) {
      return "purchase";
    }

    if (
      lower.includes("recommend") ||
      lower.includes("suggest") ||
      lower.includes("best for") ||
      lower.includes("which") ||
      lower.includes("what should") ||
      lower.includes("budget") ||
      lower.includes("looking for") ||
      lower.includes("need a") ||
      lower.includes("strong laptop") ||
      lower.includes("for coding") ||
      lower.includes("for gaming") ||
      lower.includes("for design") ||
      lower.includes("for graphic") ||
      lower.includes("good for") ||
      lower.includes("best for") ||
      lower.includes("suitable for") ||
      lower.includes("can handle") ||
      lower.includes("that can") ||
      lower.includes("affordable") ||
      lower.includes("show me") ||
      lower.includes("best laptop") ||
      lower.includes("what laptop") ||
      lower.includes("what computers") ||
      lower.includes("do you have any laptop") ||
      lower.includes("do you have laptops") ||
      lower.includes("what phones") ||
      lower.includes("best phone") ||
      lower.includes("what do you have") ||
      lower.includes("what do you sell") ||
      lower.includes("do you have any")
    ) {
      return "recommendation";
    }

    const product = findProduct(text, PRODUCTS);
    if (product) {
      return "product_info";
    }

    if (lower.includes("spec") || lower.includes("feature") || lower.includes("detail") || lower.includes("tell me about") || lower.includes("what is") || lower.includes("more info")) {
      if (findProduct(text, PRODUCTS)) return "product_info";
      return "recommendation";
    }

    return "general";
  }

  function handleAddress(): AgentResponse {
    if (STORE.storeAddress && STORE.storeAddress.trim()) {
      let text = `You can find us at: ${STORE.storeAddress.trim()}.`;
      if (STORE.deliveryPolicy && STORE.deliveryPolicy.trim()) {
        text += `\n\nDelivery info: ${STORE.deliveryPolicy.trim()}`;
      }
      return { text };
    }
    return {
      text: "We currently operate online, so we don't have a physical store address. We deliver to your doorstep! Please contact us directly if you'd like to arrange a pickup.",
    };
  }

  function handleDelivery(): AgentResponse {
    if (STORE.deliveryPolicy && STORE.deliveryPolicy.trim()) {
      return { text: `Here's our delivery policy: ${STORE.deliveryPolicy.trim()}` };
    }
    return {
      text: "We offer delivery to your specified address. You can provide your delivery address when you proceed to checkout, and our store owner will handle the shipping for you.",
    };
  }

  function respond(userText: string): AgentResponse {
    const intent = detectIntent(userText);

    switch (intent) {
      case "greeting":
        return generateGreeting();

      case "product_info": {
        const product = findProduct(userText, PRODUCTS);
        if (product) return handleProductInfo(product);
        if (PRODUCTS.length === 0) return { text: "Our catalog is being updated. Please check soon!" };
        return handleRecommendation(userText);
      }

      case "recommendation":
        return handleRecommendation(userText);

      case "negotiation":
        return handleNegotiation(userText);

      case "purchase":
        return handlePurchase(userText);

      case "address":
        return handleAddress();

      case "delivery":
        return handleDelivery();

      default:
        if (PRODUCTS.length === 0) {
          return { text: "Our catalog is being updated with new products. Please check back soon!" };
        }
        const useCase = detectUseCase(userText.toLowerCase());
        if (useCase !== "general") {
          return recommendByUseCase(userText, useCase);
        }
        const best = [...PRODUCTS].sort((a, b) => b.price - a.price)[0];
        state.productId = best.id;
        return {
          text: `Good question! Honestly, if I had to pick one thing I'd point you to, it'd be the ${best.name}. ${best.description} ${priceLine(best)}\n\nBut tell me a bit more about what you need it for — coding, gaming, design, battery life, or something else? I can narrow it down to the perfect match for you.`,
          productCard: { productId: best.id },
        };
    }
  }

  return { respond, getState: () => ({ ...state }) };
}
