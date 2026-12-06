LegitCheck

Live site: https://legitcheck-tau.vercel.app

LegitCheck is a free website that rates job postings, emails and text messages as Low, Medium or High scam risk and explains why. Paste the text, or upload a screenshot, and two layers review it:

A rule engine of 67 sourced rules (25 job posting, 25 email, 17 text message) based on FTC, BBB, FBI IC3, IRS and Social Security guidance. The rules, weights and sources are stored in Supabase.
An AI review by Claude Haiku 4.5 (Anthropic API) that reads tone and intent and catches subtle scams the rules miss.

The overall rating is the higher of the two layers. The results page explains the rating, marks the suspicious phrases in the user's own text, names the likely scam type and recommends safety actions. LegitCheck never opens or clicks a link in the text it is given, and it does not save the text it scans.

Capstone project, CPSC, Christopher Newport University, Fall 2026. Author: Clifford Wetherbee. Faculty mentor: Dr. Mohammad Almalag.

How to test the live site
Open https://legitcheck-tau.vercel.app
Pick a type at the top: Job Posting, Email or Text Message.
Click Sample scam or Sample legitimate under Try an example to fill in a made-up message, or paste your own text, or upload or paste a screenshot.
Click Check This (Job Posting, Email or Text Message). You should see:
an overall risk level (Low, Medium or High)
the red flags found, each with a weight, an explanation and its source, with the matching phrases marked in your text
an AI review section, a scam-type card and recommended safety actions
Other pages: Database (every rule with its weight and source), How It Works, About, Report a Scam, Privacy and Terms.

The sample scam messages are written to contain red flags, and the sample legitimate messages are written to look normal. No detection system is perfect, and a clean result is not a guarantee.

Features
Job posting, email and text message scanning, each with its own rules
Screenshot upload or clipboard paste, read with in-browser OCR (Tesseract.js). Images are never uploaded.
Rule engine plus AI review, with one overall rating
Highlighted suspicious phrases, scam-type card and safety actions
Domain age and short-link lookup shown for context only (RDAP). It does not change the rating.
Wrong-tab warning when the text looks like another type
Live scan counts and average scan times on the home page
Public Database page listing every rule and its source
Rate limiting, a text length cap and a spending limit on the AI account
Responsive layout with a mobile menu, and light and dark modes
Tech stack

Next.js (App Router), React, TypeScript, Tailwind CSS, Supabase (PostgreSQL), Anthropic API, Tesseract.js, deployed on Vercel. Pushing to the main branch on GitHub deploys the site automatically.

Folder map
app/ : pages and API routes
app/page.tsx : scanner page
app/results/ : results page
app/database/ : public rules database page
app/how-it-works/, app/about/, app/report/, app/privacy/, app/terms/ : information pages
app/api/analyze/ : rule engine route (reads the rules from Supabase)
app/api/ai-analyze/ : AI review route
app/api/domain-check/ : domain age and short-link lookup route
app/api/stats/ : scan counts and average times
components/ : shared page parts (site header)
lib/ : shared code
detection.ts, emailDetection.ts, textDetection.ts : rule matching for each type
sharedRules.ts : rules shared by emails and text messages
matching.ts : phrase matching helpers
typeCheck.ts : wrong-tab detection
scamTypes.ts : scam types shown on the results page
ocrClean.ts : cleans text read from screenshots
domain.ts : domain extraction and lookups
rateLimit.ts : request limits and text length cap
supabase.ts : database client
database/ : SQL scripts for the Supabase database
public/ : static files
Running it locally

You need Node.js 20 or newer, a free Supabase project and an Anthropic API key.

Install dependencies:
npm install
Set up the database. In the Supabase dashboard, open SQL Editor and run the whole of database/setup.sql once. It creates the rules and scan_stats tables, their access policies and the stats functions, and loads all 67 rules.
Create a file named .env.local in the project root. Never commit this file.
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
ANTHROPIC_API_KEY=your-anthropic-key

The Supabase values are under Project Settings, API. The AI review needs the Anthropic key. Without it, the rule engine still works and the results page says the AI review was unavailable.

Start the site:
npm run dev

Open http://localhost:3000. For a production build, run npm run build and then npm start.

Deploying

Import the repository into Vercel and add the same three environment variables under Project Settings, Environment Variables. Every push to main then deploys automatically.

Limits and honesty
Many of the scam emails and all of the text messages used in testing were written for testing, so the test results show a pattern and are not a final accuracy figure. In a test of 60 messages (30 legitimate, 30 scam), the rules alone caught 15 of 30 scams, and rules plus the AI caught 28 of 30. The AI review raised false alarms on 5 of the 30 legitimate messages.
LegitCheck does not read a posting from a link, because sites like LinkedIn and Indeed block automated reading. Paste the text instead.
A clean result is not a guarantee that a message is safe.