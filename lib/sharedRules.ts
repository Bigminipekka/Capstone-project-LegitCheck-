import { matchAny, Hit } from "./matching";
 
export type RuleKind = "job_posting" | "email" | "text_message";
 
export interface RuleMatch {
  indicator: string;
  matched: boolean;
  hits: Hit[];
}
 
interface SharedCheck {
  indicator: string;
  kinds: RuleKind[];
  find: (t: string) => Hit[] | null;
}
 
// Rules for scam patterns that show up in more than one kind of message. Each
// one has a row in the Supabase rules table for every kind it applies to, with
// the indicator text below copied exactly (see database/new-rules.sql). Job
// postings already have their own gift card and payment rules in detection.ts,
// so these are only used for emails and text messages.
const SHARED_CHECKS: SharedCheck[] = [
  {
    indicator: "Asks you to buy gift cards or send gift card codes",
    kinds: ["email", "text_message"],
    find: (t) =>
      matchAny(
        [
          // "pick up 4 Apple gift cards" (a number, not just "a gift card")
          /\b(buy|purchase|pick up|get)\s+(me\s+|us\s+)?(\d+|one|two|three|four|five|six|several|a few|some|multiple)\s+[\w$ ,()]{0,40}?gift ?cards?\b/i,
          // "send the code from the gift card", "text me the gift card number"
          /\b(send|text|email|share|read|give|provide|photograph)\b[^.\n]{0,60}\b(codes?|numbers?|pins?|photos?|pictures?|serial)\b[^.\n]{0,40}\bgift ?cards?\b/i,
          /\b(send|text|email|share|read|give|provide)\b[^.\n]{0,30}\bgift ?cards?\b[^.\n]{0,40}\b(codes?|numbers?|pins?|photos?|pictures?|serial)\b/i,
        ],
        t
      ),
  },
  {
    indicator:
      "Asks you to send money by Zelle, Venmo, Cash App, wire transfer or crypto",
    kinds: ["email", "text_message"],
    find: (t) =>
      matchAny(
        [
          /\b(send|pay|transfer|wire|zelle)\b[\s\S]{0,80}\$\s?\d[\d,]*(\.\d{2})?[\s\S]{0,80}\b(by|via|through|on|with|to)\b[\s\S]{0,15}\b(zelle|venmo|cash ?app|western union|moneygram|bitcoin|crypto(currency)?|wire( transfer)?)\b/i,
          /\b(zelle|venmo|cash ?app|western union|moneygram|bitcoin|crypto(currency)?|wire transfer)\b[\s\S]{0,120}?\b(send|pay|transfer)\b[\s\S]{0,60}\$\s?\d/i,
        ],
        t
      ),
  },
  {
    indicator: "Says payment or bank details have changed",
    kinds: ["email", "text_message"],
    find: (t) =>
      matchAny(
        [
          /\b(we|our|i|my)\b[^.\n]{0,15}\b(switched|changed|moved)\b[^.\n]{0,60}\b(bank|banking|account|rent collection|rent payments?|wire|zelle|payee)\b/i,
          /\b(new|changed|updated|different)\s+(bank|banking|account|payment|wire|routing|payee)\s+(details|information|instructions|number|account)\b/i,
        ],
        t
      ),
  },
  {
    indicator: "Promises big investment returns or invites you to a tips or trading group",
    kinds: ["email", "text_message"],
    find: (t) =>
      matchAny(
        [
          /\b(earn(ed)?|returns?|profits?|gain(s|ed)?|made|make)\b[^.\n]{0,40}\b\d{2,3}\s?%[^.\n]{0,40}\b(last (month|week)|per (month|week|day)|a (month|week|day)|monthly|weekly|daily|guaranteed)\b/i,
          /\b(private|vip|exclusive)\b[^.\n]{0,25}\b(stock|trading|crypto|forex|investment|investing)\b[^.\n]{0,25}\b(tips|signals|picks|group|club|channel|community)\b/i,
          /\bguaranteed\s+(returns?|profits?)\b/i,
        ],
        t
      ),
  },
  {
    indicator: "Asks you to pay a fee or tax to release money, a prize, a package or a loan",
    kinds: ["email", "text_message"],
    find: (t) =>
      matchAny(
        [
          /\b(pay|send|deposit|cover)\b[^.\n]{0,50}\b(fee|fees|tax|taxes|charge|insurance|duty|duties)\b[^.\n]{0,70}\b(release|claim|receive|unlock|withdraw|clear|collect)\b[^.\n]{0,40}\b(your )?(funds|winnings|prize|package|parcel|inheritance|loan|payment|money|earnings|reward|refund)\b/i,
        ],
        t
      ),
  },
  {
    indicator: "Asks you to change payroll or direct deposit details",
    kinds: ["email", "text_message"],
    find: (t) =>
      matchAny(
        [
          /\b(change|update|switch|redirect|modify)\b[^.\n]{0,25}\b(direct deposit|payroll|paycheck|salary)\b[^.\n]{0,50}\b(details|information|info|account|bank|routing)\b/i,
        ],
        t
      ),
  },
  {
    indicator: "Asks for secrecy or tells you not to call to check",
    kinds: ["email", "text_message"],
    find: (t) =>
      matchAny(
        [
          /\bkeep (this|it) (between us|private|confidential|a secret|secret|to yourself)\b/i,
          /\b(do not|don'?t|please don'?t|please do not) (tell|share this with|mention (this )?to) (anyone|anybody|your (family|friends|bank|manager|boss|husband|wife))\b/i,
          /\b(do not|don'?t) call (me|us)\b/i,
        ],
        t
      ),
  },
  {
    indicator: "Says a phone broke or the number changed, then asks for money",
    kinds: ["text_message"],
    find: (t) =>
      matchAny(
        [
          /\b(new number|phone (screen )?(broke|is broken|was broken|cracked)|(broke|lost|cracked|dropped) my phone|using (a|my) friend'?s phone)\b[\s\S]{0,200}\b(send|need|can you|could you|please|help)\b[\s\S]{0,100}(\$\s?\d|money|zelle|venmo|cash ?app|gift ?cards?)/i,
        ],
        t
      ),
  },
];
 
export function checkSharedRules(text: string, kind: RuleKind): RuleMatch[] {
  return SHARED_CHECKS.filter((c) => c.kinds.includes(kind)).map((check) => {
    const hits = check.find(text);
    return {
      indicator: check.indicator,
      matched: hits !== null,
      hits: hits || [],
    };
  });
}
 
// Every shared indicator with the kinds it applies to, for building the SQL
export const SHARED_INDICATORS = SHARED_CHECKS.map((c) => ({
  indicator: c.indicator,
  kinds: c.kinds,
}));
