import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const VISITOR_KEY = "vendormind_visitor_id";
const PRESENCE_CHANNEL = "vendormind-online";

function getVisitorId(): string {
  const existing = localStorage.getItem(VISITOR_KEY);
  if (existing) return existing;
  const id = crypto.randomUUID();
  localStorage.setItem(VISITOR_KEY, id);
  return id;
}

export function usePresence(email: string | null, role: "customer" | "visitor", track = true) {
  const [onlineCount, setOnlineCount] = useState(0);

  useEffect(() => {
    const visitorId = getVisitorId();
    const channel = supabase.channel(PRESENCE_CHANNEL, {
      config: { presence: { key: visitorId } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        setOnlineCount(Object.keys(channel.presenceState()).length);
      })
      .subscribe(async (status) => {
        if (track && status === "SUBSCRIBED") {
          await channel.track({ email, role, online_at: new Date().toISOString() });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [email, role, track]);

  return onlineCount;
}
