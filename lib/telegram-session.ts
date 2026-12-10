import type { StorageAdapter } from "grammy";
import { redis } from "./redis";

export type Step = "menu" | "consent" | "child" | "age" | "parent" | "relationship" | "customRelationship" | "phone" | "email" | "address" | "confirm" | "done";

export interface SessionData {
  step: Step;
  requestId: string;
  child: string;
  age: string;
  parent: string;
  relationship: string;
  customRelationship: string;
  phone: string;
  email: string;
  address: string;
  promptMessageIds: number[];
  userAnswerMessageIds: number[];
  consentGiven: boolean;
}

export function initialSession(): SessionData {
  return { step: "menu", requestId: "", child: "", age: "", parent: "", relationship: "", customRelationship: "", phone: "", email: "", address: "", promptMessageIds: [], userAnswerMessageIds: [], consentGiven: false };
}

export const sessionStorage: StorageAdapter<SessionData> = {
  async read(key) {
    const data = await redis.get<SessionData>(`telegram:session:${key}`);
    return data ? { ...initialSession(), ...data } : undefined;
  },
  async write(key, value) {
    await redis.set(`telegram:session:${key}`, value, { ex: 86400 });
  },
  async delete(key) {
    await redis.del(`telegram:session:${key}`);
  },
};
