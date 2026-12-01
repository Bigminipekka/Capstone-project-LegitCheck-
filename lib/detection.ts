import { findAll, matchAny, Hit } from "./matching";
 
export interface RuleMatch {
  indicator: string;
  matched: boolean;
  hits: Hit[];
}
 
// Runs of extra spaces, ignoring the wide spacing around separators like " | "
function doubleSpaceRuns(text: string): Hit[] {
  const separators = findAll(/\s+[|•·]\s+/, text);
  return findAll(/ {2,}/, text).filter(
    (run) => !separators.some((s) => run.start >= s.start && run.end <= s.end)
  );
}
 
// Drops matches that are clearly about something that happens after an offer
// or after being hired, since asking for details at that point is normal.
function notAfterOffer(hits: Hit[] | null, text: string): Hit[] | null {
  if (!hits) return null;
  const kept = hits.filter(
    (h) =>
      !/\b(after|once|upon|following)\b[^.\n]{0,50}\b(offer|hired|hire|accept(ed|ance)?|start date|first day)\b/i.test(
        text.slice(Math.max(0, h.start - 100), h.end)
      )
  );
  return kept.length > 0 ? kept : null;
}
 
// Each check returns the matched phrases when the rule fires, or null when it
// does not. An empty list means it fired with no single phrase to point to.
export function checkRules(text: string): RuleMatch[] {
  const checks: { indicator: string; find: (t: string) => Hit[] | null }[] = [
    {
      indicator:
        'Requests upfront payment (training, equipment, background check, "processing fee")',
      find: (t) =>
        matchAny(
          [
            /(you (must|will need to|are required to) (pay|purchase|cover)(?=.{0,60}(training|equipment|software|kit|materials|registration|supplies|fees?|background check|deposit|laptop|computer|\$\s?\d))|upfront (fee|payment|cost|deposit)|refundable.{0,15}deposit|(?<!direct )deposit (is|are) required|reimbursed (on|after) your first (check|paycheck))/i,
            /\b(you|applicants?|candidates?|new hires?)\s+(will\s+)?(need to|have to|must|are required to|are responsible for)\s+(pay|purchase|buy|cover|send|deposit)\b.{0,60}\b(training|equipment|software|starter kit|kit|materials|registration|supplies|fee|deposit)\b/i,
            /\b(pay|send|transfer)\b.{0,30}\$\s?\d[\d,]*.{0,60}\b(fee|deposit|training|equipment|kit|processing|registration|software|activation|to (start|begin|activate|get started|secure))\b/i,
            /(?<!\bno\s)(?<!\bwithout\s)\b(registration|processing|activation|onboarding|training|equipment) fee\b/i,
          ],
          t
        ),
    },
    {
      indicator: "Salary significantly above market rate for the role/location",
      find: (t) =>
        matchAny([/\$\s?[4-9][0-9](\.\d+)?\s?(\/|per)\s?(hour|hr)/i], t),
    },
    {
      indicator: "Asks for bank account/SSN before an offer or interview",
      find: (t) =>
        notAfterOffer(
          matchAny(
            [
              /(bank account|social security|ssn|routing number).{0,40}(verif|setup|submit|provide)/i,
              /submit (your )?(ssn|social security)/i,
              /\b(send|provide|submit|share|email|upload|give|enter|confirm|supply|text)\b[^.\n]{0,50}\b(your|us)\s+(own\s+)?(ssn|social security( number)?|date of birth|dob|bank (account|details|info|information|login|statement)|routing number|account number)|\b(upload|send|email|submit)\b[^.\n]{0,30}\b(photo|picture|scan|copy) of your (driver'?s\s+)?(id|licen[sc]e|passport)/i,
              /\b(ssn|social security number|date of birth|bank (account )?(details|info|information|number)|routing number|account number)\b.{0,50}\b(is required|are required|required to|needed to|to (get started|begin|start|onboard|set ?up|process|complete|verify|finali[sz]e)|for (onboarding|verification|direct deposit|payroll))/i,
            ],
            t
          ),
          t
        ),
    },
    {
      indicator: "Says a portal or form will ask for your SSN or bank details",
      find: (t) =>
        notAfterOffer(
          matchAny(
            [
              /\b(portal|link|form|page|website|platform|system|software)\b[^.\n]{0,80}\b(ask|asks|asking|require|requires|request|requests|collect|collects|prompt|prompts|will ask|will require)\b[^.\n]{0,60}\b(ssn|social security|bank (account|details|information)|routing number|direct deposit)\b/i,
            ],
            t
          ),
          t
        ),
    },
    {
      indicator: "Involves depositing a check and wiring back excess funds",
      find: (t) =>
        matchAny(
          [
            /(deposit|cash).{0,30}check.{0,40}wire.{0,30}(back|excess|remaining)/i,
            /\b(deposit|cash|mobile deposit)\b[\s\S]{0,40}\b(check|cheque)\b[\s\S]{0,150}\b(send|wire|transfer|zelle|cash ?app|venmo|pay)\b[\s\S]{0,80}\b(back|remaining|rest|balance|excess|vendor|supplier|supplies|equipment|gift cards?)/i,
            /\b(send|mail|issue|ship)\b[\s\S]{0,30}\byou\b[\s\S]{0,20}\b(a )?(check|cheque)\b[\s\S]{0,200}\b(purchase|buy|order|supplies|equipment)/i,
          ],
          t
        ),
    },
    {
      indicator:
        "Requests payment via gift cards, cryptocurrency, or wire transfer",
      find: (t) =>
        matchAny(
          [
            /\b(pay|paid|payment|payments|send|sent|purchase|buy|deposit|fee|fees|cost)\b.{0,60}\b(gift cards?|cryptocurrency|crypto|bitcoin|usdt|wire transfer|western union|zelle|cash ?app|venmo|money order|prepaid card)\b/i,
            /\b(gift cards?|cryptocurrency|crypto|bitcoin|usdt|wire transfer|western union|zelle|cash ?app|venmo|money order|prepaid card)\b.{0,60}\b(pay|paid|payment|payments|send|sent|purchase|buy|deposit|fee|fees|cost)\b/i,
          ],
          t
        ),
    },
    {
      indicator:
        "Recruiter uses a free personal email instead of a company domain",
      find: (t) =>
        matchAny([/[\w.+-]*@(gmail|yahoo|outlook|hotmail)\.com/i], t),
    },
    {
      indicator:
        "Entire process happens via text, WhatsApp, or Telegram with no phone or video call",
      find: (t) =>
        matchAny(
          [
            /\b(whatsapp|telegram)\b/i,
            /\b(interview|apply|application|contact|hiring|recruiter|onboarding)\b.{0,60}\b(via|by|through|over)\s+(text|sms)\b/i,
            /\b(text|sms)\s+(us|me|our|the)\s+(hiring|recruiter|manager|coordinator|team)/i,
          ],
          t
        ),
    },
    {
      indicator: "High pressure language urging an immediate decision or application",
      find: (t) =>
        matchAny(
          [
            /\b(immediate start|urgent hire|limited spots|act fast|start immediately|asap|apply within 24 hours|apply today or|only a few spots|hurry (up|and apply|before)|don't wait|act now)\b/i,
          ],
          t
        ),
    },
    {
      indicator: "Task based jobs that later ask you to pay in",
      find: (t) =>
        matchAny(
          [
            /(rate videos|like posts|boost rankings|complete tasks).{0,60}(earn|payment)/i,
            /\b(deposit|top[- ]?up|recharge|fund|add)\b[\s\S]{0,40}\b(account|wallet|balance)\b[\s\S]{0,80}\b(to (continue|unlock|activate|begin|start|proceed|withdraw|release|resume)|before (you|withdraw))/i,
            /\b(task|merchant|platform) (account|wallet)\b[\s\S]{0,80}\b(deposit|recharge|top[- ]?up)/i,
            /\bnegative (balance|account)\b[\s\S]{0,60}\b(deposit|recharge|top[- ]?up|pay)/i,
            /\bcombination (tasks?|orders?)\b/i,
            /\b(activation|starting|minimum|initial) (balance|deposit)\b[\s\S]{0,80}\b(to (start|begin|activate|unlock|withdraw|continue)|before (you|your))\b/i,
          ],
          t
        ),
    },
    {
      indicator:
        "Job involves reshipping or repackaging goods to another address",
      find: (t) =>
        matchAny([/(reship|repackag).{0,30}(address|package|item)/i], t),
    },
    {
      indicator: "Receive and forward money or goods for someone else",
      find: (t) =>
        matchAny(
          [
            /\b(receive|accept|collect)\b[\s\S]{0,60}\b(payments?|funds|deposits?|money|wire transfers?|checks?)\b[\s\S]{0,100}\b(forward|transfer|send|remit|wire)\b[\s\S]{0,60}\b(rest|remainder|balance|remaining|beneficiar\w+)/i,
            /\bkeep\b[\s\S]{0,15}(\d{1,2}\s?%|a (percentage|portion|commission|cut)|your (commission|share|cut))[\s\S]{0,100}\b(forward|send|transfer|remit|wire)\b/i,
            /\b(receive|accept|use)\b[\s\S]{0,50}\byour (personal|own) (bank |checking |savings )?account\b[\s\S]{0,80}\b(payments?|funds|transfers?|deposits?)/i,
            /\b(receive|accept)\b[\s\S]{0,50}\b(packages?|parcels?|shipments?)\b[\s\S]{0,50}\b(at|to) your (home|house|address|residence)/i,
            /\bforward(ing)? (the )?(packages?|parcels?|shipments?)\b/i,
          ],
          t
        ),
    },
    {
      indicator: "Promises of getting rich without leaving your house",
      find: (t) =>
        matchAny(
          [
            /(work from home).{0,40}(easy money|get rich|no experience|high pay)/i,
            /no experience needed.{0,40}(high pay|\$[4-9][0-9])/i,
          ],
          t
        ),
    },
    {
      indicator: "Generic job title with vague duties",
      find: (t) => {
        const titleHits = findAll(
          /(personal assistant|administrative assistant|customer service rep)/i,
          t
        );
        if (titleHits.length === 0) return null;
        const hasDuties =
          /responsibilities include|duties include|you will|essential duties|essential functions|key responsibilities|job duties|what you'?ll do|the role|as a cook|requirements/i.test(
            t
          );
        return hasDuties ? null : titleHits;
      },
    },
    {
      indicator:
        "No interview required or on the spot offer with no formal process",
      find: (t) =>
        matchAny(
          [
            /(no interview required|no interview necessary|hired on the spot|offer.{0,20}immediately.{0,20}no interview|start right away.{0,20}no interview)/i,
          ],
          t
        ),
    },
    {
      indicator: "Asks you to pay to unlock or withdraw earnings already made",
      find: (t) =>
        matchAny(
          [
            /(pay|fee).{0,30}(unlock|withdraw|release).{0,20}(earnings|funds|payment)/i,
            /\b(withdraw|withdrawal|release)\b[\s\S]{0,40}\b(requires?|need|must|only after)\b[\s\S]{0,40}\b(deposit|fee|payment|pay)\b/i,
          ],
          t
        ),
    },
    {
      indicator: "Poor spelling and grammar in the posting or messages",
      find: (t) => {
        const hits: Hit[] = [];
        hits.push(
          ...findAll(
            /(recieve|beleive|occured|seperate|untill|definately|acheive|goverment|reccomend|neccessary)/i,
            t
          )
        );
        const spaceRuns = doubleSpaceRuns(t);
        if (spaceRuns.length > 3) hits.push(...spaceRuns);
        // A lowercase word right after a period near the start of the text.
        // Common abbreviations (inc., etc., e.g., U.S.) are skipped, and it has
        // to happen at least twice so a single slip does not count.
        const lowerAfterPeriod = findAll(
          /\b[a-z]{3,}\. [a-z]{2,}/,
          t.slice(0, 500)
        ).filter(
          (h) =>
            !/\b(inc|etc|vs|approx|dept|est|corp|ltd|co|mgmt|assn|govt|jr|sr|dr|mr|mrs|ms)\. /i.test(
              t.slice(h.start, h.end + 1)
            )
        );
        if (lowerAfterPeriod.length >= 2) hits.push(...lowerAfterPeriod);
        return hits.length > 0 ? hits : null;
      },
    },
    {
      indicator: "Unsolicited contact where you did not apply first",
      find: (t) =>
        matchAny(
          [
            /(we found your resume|you (have been|were) selected|came across your profile|reaching out to you regarding|noticed your (profile|resume))/i,
          ],
          t
        ),
    },
    {
      indicator:
        "Charges a fee for job placement, certification or a guaranteed government job",
      find: (t) =>
        matchAny(
          [
            /\b(federal|government|postal|usps|post office)\s+jobs?\b[\s\S]{0,80}(?<!\bno\s)(?<!\bwithout\s)(\bfor a fee\b|\b(exam|application|processing|registration|placement) fees?\b|\bpay (a |an |the )?\$\s?\d[\d,]*|\bguarantee[d]?\b)/i,
            /(?<!\bno\s)(?<!\bwithout\s)\b(job )?placement (fee|charge)\b/i,
            /(?<!\bno\s)(?<!\bwithout\s)\b(certification|job (list|listing|directory|database)|guarantee)s?\s+(fee|cost)\b/i,
            /\b(pay|buy|purchase)\b[^.\n]{0,40}\b(certification|job (list|listing|directory|database))\b[^.\n]{0,40}\b(to|before|in order to)\b[^.\n]{0,20}\b(start|apply|get hired|be hired|qualify)/i,
          ],
          t
        ),
    },
    {
      indicator: "Mystery shopper job that involves a check or sending money",
      find: (t) =>
        matchAny(
          [
            /\b(mystery|secret) shopp(er|ing)\b[\s\S]{0,250}\b(check|cheque|money order|cashier'?s|western union|moneygram|gift cards?|wire)\b/i,
            /\b(check|cheque|money order|cashier'?s)\b[\s\S]{0,250}\b(mystery|secret) shopp(er|ing)\b/i,
          ],
          t
        ),
    },
    {
      indicator: "Asks you to buy products or inventory that you then resell",
      find: (t) =>
        matchAny(
          [
            /\b(buy|purchase|order)\b[\s\S]{0,40}\b(products?|inventory|merchandise|luxury (goods|items|products)|starter (kit|package))\b[\s\S]{0,60}\b(to )?(resell|re-sell|sell (on|through|for))/i,
            /\bresell\w*\b[\s\S]{0,60}\byou (must|will need to|need to|have to) (buy|purchase|pay)\b/i,
          ],
          t
        ),
    },
    {
      indicator: "Promises large pay for very little work or time",
      find: (t) =>
        matchAny(
          [
            /\b(earn|make)\b[^.\n]{0,15}\$\s?\d[\d,]*\s?(\/|per|a|each)\s?(day|week)\b[^.\n]{0,80}\b(few (hours|minutes)|little (work|effort)|minimal (work|effort)|no (skills|experience)|simple)\b/i,
            /\b(little|minimal) (work|effort)\b[^.\n]{0,40}\b(earn|make|income|pay|money)\b/i,
          ],
          t
        ),
    },
    {
      indicator:
        "Vague company description with no contact info, headquarters, or verifiable details",
            find: (t) => {
        const hasEmail = /@[\w.-]+\.\w+/i.test(t);
        const hasWebsite = /(www\.|https?:\/\/)/i.test(t);
        const hasLegalEntity = /\b(inc|llc|corp|corporation|ltd)\b\.?/i.test(t);
        // A city and state, or a street address, counts as an identifying detail
        const hasLocation =
          /\b[A-Z][a-z]+(?: [A-Z][a-z]+)*, [A-Z]{2}\b/.test(t) ||
          /\b\d{1,5} [A-Za-z0-9.]+(?: [A-Za-z0-9.]+){0,3} (?:street|st|avenue|ave|road|rd|boulevard|blvd|drive|dr|lane|ln|way|highway|hwy)\b/i.test(
            t
          );
        // A long posting with an "About us" style section describes the
        // company, even when it has no web address or street address, and a
        // very long posting is rarely a vague one
        const describesCompany =
          /\b(about (us|the company|the team|[A-Z][\w&.-]+)|who we are|our (mission|company|story|team|values)|company (overview|description|profile)|why join|why work (at|with|for))\b/i.test(
            t
          );
        if ((describesCompany && t.length >= 1200) || t.length >= 3000)
          return null;
        // Based on what is missing, so there is no phrase to point to
        return !hasEmail && !hasWebsite && !hasLegalEntity && !hasLocation
          ? []
          : null;
      },
    },
  ];
 
  return checks.map((check) => {
    const hits = check.find(text);
    return {
      indicator: check.indicator,
      matched: hits !== null,
      hits: hits || [],
    };
  });
}