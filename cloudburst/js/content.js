/* Copy for the cards, disc and panels, plus the two settings the forms use. */
window.CONTENT = {
  /* Where the forms save: the website's own Supabase (weita-website), public values only.
     The publishable key can only call api.cloudburst_interest and api.cloudburst_ask
     (see db/website_cloudburst_intake.sql). The portal copies sign-ups in from there. */
  intake: { url: 'https://rkbikkwkxyububaiiyxx.supabase.co', key: 'sb_publishable_yMMI7Td1kIWcaadK2yptmQ_4-kBN_rD' },
  /* Shown only if a form cannot send. */
  mail: 'sales@weita.in',
  /* Ask the leaders, the talent form. Every "Join as talent" button opens it. */
  surveyUrl: 'ask/',
  photos: [
    { src: 'img/room/arrive.jpg', label: 'Arrive', alt: 'Talent checking in at the registration desk', x: 44 },
    { src: 'img/room/table.jpg', label: 'Find your table', alt: 'Two people talking in a hall set with round tables, Cloudburst on the screen', x: 47 },
    { src: 'img/room/ask.jpg', label: 'Raise a hand', alt: 'A woman in the audience raising her hand to ask a question', x: 42 },
    { src: 'img/room/mic.jpg', label: 'Take the mic', alt: 'A man in the audience asking a question into a microphone', x: 38 },
    { src: 'img/room/stage.jpg', label: 'Bring your question', alt: 'The hall set with round tables, the question for the leaders on the screen', x: 58 }
  ],
  ways: [
    { intent: 'talent', who: 'Join as talent', photo: 'img/room/ask.jpg', x: 42, h: 'Put your question to the leaders', p: '5 to 15+ years in cloud security, DevSecOps, IAM, PAM, security architecture or AppSec. Ask the leaders. Our team reaches out if your profile fits the room.', a: 'Ask the leaders', survey: true },
    { intent: 'sponsor', who: 'Sponsor', photo: 'img/room/table.jpg', x: 47, h: 'Be visible in the room. Meet your talent.', p: 'Your brand and your leaders in front of 150 senior cloud security people you rarely reach, on the day and in everything that comes out of it.', a: 'Sponsor the room' },
    { intent: 'exhibit', who: 'Exhibit', photo: 'img/room/arrive.jpg', x: 44, h: 'Be visible. Launch your product there.', p: 'Show, demo or launch what you build to the practitioners who use it. Tools, labs, training and gear this talent buys.', a: 'Exhibit' }
  ],
  /* bands = seats for 5–8 yrs, 8–12 yrs, 12+ yrs. All areas add up to 150. */
  areas: [
    { name: 'Cloud security', short: 'Cloud security', bands: [8, 14, 13], cap: 'The people who keep cloud estates safe at scale', roles: ['Head of Cloud Security', 'Cloud Security Architect', 'Cloud Security Engineer', 'Cloud Risk Manager'], own: 'Guardrails, posture and incident response across AWS, Azure and GCP.', q: 'What will a cloud security leader hire for in 2027 that they didn’t in 2025?' },
    { name: 'Identity (IAM)', short: 'Identity', bands: [6, 10, 9], cap: 'The people who decide who gets in', roles: ['IAM Lead', 'IAM Architect', 'Identity Engineer', 'Zero Trust Architect'], own: 'Access for people, machines and now AI agents.', q: 'Who owns identity when AI agents act on our behalf?' },
    { name: 'Privileged access (PAM)', short: 'Privileged access', bands: [5, 8, 7], cap: 'The people who guard the keys', roles: ['PAM Lead', 'PAM Architect', 'Director, Information Security'], own: 'Admin access, secrets and the accounts attackers want most.', q: 'Where does privileged access break first when teams move fast?' },
    { name: 'DevSecOps', short: 'DevSecOps', bands: [7, 10, 8], cap: 'The people who put security into the pipeline', roles: ['DevSecOps Lead', 'Platform Security Engineer', 'Kubernetes Security Engineer'], own: 'Security checks that ship with every build, without slowing it.', q: 'How much security can developers really own?' },
    { name: 'Security architecture', short: 'Architecture', bands: [3, 9, 13], cap: 'The people who design the whole picture', roles: ['Security Architect', 'Zero Trust Architect', 'Threat Modelling Lead'], own: 'The blueprint every other team builds on.', q: 'What did the people you promoted to architect do differently?' },
    { name: 'AppSec', short: 'AppSec', bands: [5, 8, 7], cap: 'The people who secure what gets built', roles: ['AppSec Lead', 'Product Security Lead', 'Pentest Lead'], own: 'Code, APIs and products, before and after release.', q: 'Is AI-written code making AppSec easier or harder?' }
  ],
  bandNames: [['Senior', '5–8 yrs'], ['Lead', '8–12 yrs'], ['Principal', '12+ yrs']],
  panels: [
    { h: 'Next in cloud security', q: 'Which of these will matter in your team by 2028, and what are you doing about it now?', w: 'For leaders who set cloud security direction.', seats: [['Cloud security leader', 'Moderator'], ['CISO', 'Business leader'], ['Head of Cloud Security', 'Business leader'], ['Cloud Security Architect', 'Practitioner voice']] },
    { h: 'AI on both sides', q: 'Where has AI already changed how your security team works, and what did it replace?', w: 'For leaders running AI inside security teams.', seats: [['Security engineering leader', 'Moderator'], ['VP Security Engineering', 'Business leader'], ['Detection Engineering Lead', 'Practitioner voice'], ['Product Security Lead', 'Practitioner voice']] },
    { h: 'The skills gap, honestly', q: 'Which skill did you struggle to hire for this year, and did you build it or buy it?', w: 'For the people who build security teams.', seats: [['Talent leader', 'Moderator'], ['Head of Talent Acquisition', 'Talent leader'], ['CHRO', 'Talent leader'], ['Security Engineering Manager', 'Business leader']] },
    { h: 'Growing into architect and leader roles', q: 'What did the people you promoted to architect do differently?', w: 'For leaders who grow the next leaders.', seats: [['Security architecture leader', 'Moderator'], ['Director, Information Security', 'Business leader'], ['Security Architect', 'Practitioner voice'], ['IAM Architect', 'Practitioner voice']] }
  ]
};
