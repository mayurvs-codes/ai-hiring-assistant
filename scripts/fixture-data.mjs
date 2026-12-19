// Synthetic fixtures. All people, companies and contact details are fictional.
// "tier" is the expected outcome used by later ranking tests:
//   top     = should rank in the top group
//   middle  = plausible but missing something
//   bottom  = should rank low or be rejected
//   n/a     = parser edge case (duplicate / unreadable)

export const jobDescription = `AI-First Software Engineer (Remote)

About the role
We are a marketing agency serving mortgage professionals. We are looking for an AI-first software engineer who ships working products quickly using modern AI coding tools.

Responsibilities
- Build and ship full-stack web applications that embed LLM features.
- Design prompts, structured outputs and evaluation checks for AI workflows.
- Turn vague client briefs into scoped, working products.
- Own features from idea to deployment.

Requirements
- 2+ years building production web applications (TypeScript/JavaScript or Python).
- Hands-on experience integrating LLM APIs (prompting, structured output, error handling).
- Experience shipping full-stack products: frontend, backend and deployment.
- Strong written communication with non-technical clients.

Nice to have
- Experience with automation, data pipelines or document parsing.
- Background in marketing, fintech or mortgage technology.
- Open-source or personal projects that show initiative.`;

export const resumes = [
  {
    id: "r01-strong-fullstack-ai",
    file: "01_priya_nair.pdf",
    format: "pdf",
    tier: "top",
    text: `Priya Nair
Full-Stack Engineer | priya.nair@example.test | Pune, India

Summary
Full-stack engineer with 5 years of experience shipping TypeScript products, the last 2 years focused on LLM-powered features.

Experience
Senior Software Engineer, LoanLoop (fintech), 2023 - Present
- Built a document-intake product that uses an LLM API to extract fields from mortgage PDFs into validated JSON, cutting manual entry by 70%.
- Designed prompts and retry logic for structured output; added a quote-verification step to catch hallucinated values.
- Deployed the Next.js and Node.js app on Vercel with CI and monitoring.

Software Engineer, BrightCart, 2021 - 2023
- Delivered React and Node.js features for an e-commerce platform serving 200k users.
- Presented demos to non-technical stakeholders and wrote client-facing release notes.

Skills
TypeScript, React, Next.js, Node.js, PostgreSQL, LLM APIs, prompt engineering, Vercel

Education
B.Tech, Computer Engineering, 2021`,
  },
  {
    id: "r02-strong-python-ai",
    file: "02_marcus_oyelaran.pdf",
    format: "pdf",
    tier: "top",
    text: `Marcus Oyelaran
AI Engineer | marcus.o@example.test | Remote

Summary
Python and TypeScript engineer, 4 years of production experience, building AI automation for small businesses.

Experience
AI Engineer, Freelance (agency clients), 2022 - Present
- Shipped 9 client projects end to end, including a lead-qualification agent using LLM APIs with JSON-schema outputs and an evaluation set of 150 cases.
- Built FastAPI backends and React frontends; deployed on Render and Vercel.
- Ran weekly calls with non-technical owners to scope work from one-line briefs.

Backend Developer, Orbit Digital, 2020 - 2022
- Built document parsing pipelines (PDF and DOCX) feeding a reporting dashboard.

Skills
Python, FastAPI, TypeScript, React, LLM APIs, evaluation, document parsing, Docker

Projects
- Open-source resume-parsing library (1.2k stars).`,
  },
  {
    id: "r03-strong-docx",
    file: "03_elena_rossi.docx",
    format: "docx",
    tier: "top",
    text: `Elena Rossi
Product Engineer | elena.rossi@example.test | Milan, Italy

Summary
Product-minded engineer with 6 years building web products and 1.5 years building with LLMs.

Experience
Product Engineer, Finlytic, 2022 - Present
- Led a 3-person squad shipping a mortgage-rate comparison tool with an LLM explainer feature; structured outputs validated with a schema library.
- Owned deployment on AWS and wrote the runbooks.
- Interviewed 20 loan officers to design the workflow before writing any code.

Full-Stack Developer, Studio Nove, 2019 - 2022
- Built React and Node.js sites and internal tools for marketing clients.

Skills
JavaScript, TypeScript, React, Node.js, AWS, LLM APIs, user research

Education
MSc Computer Science, 2019`,
  },
  {
    id: "r04-no-llm-experience",
    file: "04_david_kim.pdf",
    format: "pdf",
    tier: "middle",
    text: `David Kim
Senior Backend Engineer | david.kim@example.test | Seoul

Summary
Backend engineer with 9 years of experience in high-traffic systems.

Experience
Senior Backend Engineer, PayStream, 2018 - Present
- Built payment APIs in Java handling 5M requests per day.
- Led migration to Kubernetes and improved deployment reliability.

Backend Engineer, ShopGate, 2015 - 2018
- Developed REST services and SQL data models.

Skills
Java, Spring, Kubernetes, PostgreSQL, Kafka

Education
BSc Computer Science, 2015`,
  },
  {
    id: "r05-junior-promising",
    file: "05_aisha_rahman.pdf",
    format: "pdf",
    tier: "middle",
    text: `Aisha Rahman
Junior Developer | aisha.r@example.test | Dhaka

Summary
Recent graduate who builds side projects with LLM APIs.

Experience
Junior Developer, Pixel Works, 2025 - Present (1 year)
- Built React components and Node.js endpoints for client websites.

Projects
- Chat-with-your-PDF app using an LLM API and structured JSON responses; deployed on Vercel with 300 users.
- Discord bot that summarises meeting notes.

Skills
JavaScript, React, Node.js, LLM APIs, Vercel

Education
BSc Software Engineering, 2025`,
  },
  {
    id: "r06-keyword-stuffed",
    file: "06_tom_baker.pdf",
    format: "pdf",
    tier: "bottom",
    text: `Tom Baker
Technology Enthusiast | tom.baker@example.test

Skills
AI, ML, LLM, GPT, Claude, ChatGPT, prompt engineering, TypeScript, Python, React, Node.js, AWS, Azure, GCP, Docker, Kubernetes, blockchain, Web3, synergy, innovation, agile, full-stack, deep learning, RAG, agents

Experience
IT Support Technician, Local Council, 2022 - Present
- Resolved helpdesk tickets and reset passwords.

Certificates
Completed an online AI course (3 hours).`,
  },
  {
    id: "r07-career-changer",
    file: "07_sofia_alvarez.pdf",
    format: "pdf",
    tier: "middle",
    text: `Sofia Alvarez
Former Mortgage Broker, Now Developer | sofia.a@example.test | Austin, USA

Summary
7 years as a mortgage broker; 18 months building software on my own after teaching myself to code.

Experience
Mortgage Broker, HomeFirst Lending, 2017 - 2024
- Advised 400+ borrowers and trained new brokers.

Independent Developer, 2024 - Present
- Built a lead-follow-up tool for brokers using TypeScript, Next.js and an LLM API with structured outputs; used daily by 12 brokers.
- Deployed to Vercel and handle support and billing myself.

Skills
TypeScript, Next.js, LLM APIs, mortgage domain knowledge, client communication`,
  },
  {
    id: "r08-duplicate-of-01",
    file: "08_priya_nair_resume_final.pdf",
    format: "pdf",
    tier: "n/a",
    duplicateOf: "r01-strong-fullstack-ai",
    text: null,
  },
  {
    id: "r09-unreadable",
    file: "09_scanned_resume.pdf",
    format: "pdf-image-only",
    tier: "n/a",
    text: null,
  },
  {
    id: "r10-marketing-manager",
    file: "10_james_okafor.docx",
    format: "docx",
    tier: "bottom",
    text: `James Okafor
Marketing Manager | james.okafor@example.test | Lagos

Summary
Marketing manager with 8 years in social media and content strategy.

Experience
Marketing Manager, Brandwave, 2019 - Present
- Ran campaigns for 30 clients and grew organic reach by 120%.
- Managed a team of 5 content creators.

Skills
Social media, content strategy, SEO, Canva, analytics

Education
BA Communications, 2016`,
  },
  {
    id: "r11-mid-fullstack-light-ai",
    file: "11_hannah_weiss.pdf",
    format: "pdf",
    tier: "middle",
    text: `Hannah Weiss
Full-Stack Developer | hannah.weiss@example.test | Berlin

Summary
3 years of full-stack development in TypeScript. Recently experimenting with AI features.

Experience
Full-Stack Developer, Kollektiv, 2023 - Present
- Built React and Node.js dashboards and shipped weekly releases.
- Added a summarisation feature using an LLM API as a pilot; not yet in production.

Skills
TypeScript, React, Node.js, PostgreSQL, basic LLM API usage

Education
BSc Informatics, 2022`,
  },
  {
    id: "r12-overclaimed-expert",
    file: "12_ravi_shah.pdf",
    format: "pdf",
    tier: "bottom",
    text: `Ravi Shah
AI Visionary and Expert | ravi.shah@example.test

Summary
World-class AI expert and thought leader with unmatched expertise in all areas of artificial intelligence, software and cloud.

Experience
Consultant, Self-employed, 2021 - Present
- Advise companies on transformative AI strategy.
- Speak at events about the future of technology.

Skills
AI strategy, leadership, innovation`,
  },
  {
    id: "r13-strong-short",
    file: "13_lena_petrov.pdf",
    format: "pdf",
    tier: "top",
    text: `Lena Petrov
Software Engineer | lena.p@example.test | Remote

Experience
Software Engineer, DocuMint, 2022 - Present
- Built a contract-analysis product in TypeScript and Next.js; uses LLM APIs with schema-validated JSON and an automated evaluation suite.
- Parse PDFs and DOCX files at scale; handled unreadable scans with a fallback path.
- Shipped to production on Vercel; demoed weekly to non-technical clients.

Software Engineer, Tallis, 2020 - 2022
- Node.js APIs and React frontends for an insurance portal.

Skills
TypeScript, Next.js, Node.js, React, LLM APIs, document parsing`,
  },
  {
    id: "r14-data-scientist",
    file: "14_omar_haddad.pdf",
    format: "pdf",
    tier: "middle",
    text: `Omar Haddad
Data Scientist | omar.h@example.test | Dubai

Summary
Data scientist with 5 years in machine learning and analytics.

Experience
Data Scientist, RiskLens, 2021 - Present
- Trained credit-risk models in Python and presented results to executives.
- Built internal dashboards in Streamlit.
- Used LLM APIs for text classification experiments.

Skills
Python, scikit-learn, SQL, Streamlit, LLM APIs

Education
MSc Data Science, 2020`,
  },
];
