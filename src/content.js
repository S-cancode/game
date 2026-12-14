// All lesson content, distilled from Nate Herk's last 100 YouTube videos (paraphrased for a 10-year-old).
// Each room: 3 lesson boards + 1 experiment + 1 quiz = 3 stars.

export const ROOMS = [
  {
    id: 'brain', name: 'The Word Machine', icon: '🧠', subtitle: 'How AI thinks', color: '#7c4dff', floor: 'tile', floorHue: '#ece8f6',
    lessons: [
      {
        id: 'predict', title: 'AI guesses the next word',
        short: 'A chatbot writes by guessing the most likely next piece of a sentence, one piece at a time.',
        body: [
          'An AI like Claude or ChatGPT is called a language model. It read a gigantic pile of books, websites and conversations while it was learning.',
          'When you ask it something, it does not look up an answer in a book. It guesses what word should come next, then the next one, then the next one, super fast, until the answer is finished.',
          'Because it has seen so much text, its guesses are usually really good. But it is still guessing, so it can sometimes be wrong while sounding very sure.',
        ],
        analogy: 'Finish this sentence: "The cat sat on the..." You probably said "mat". The AI does the same thing, billions of times.',
        tip: 'Always double-check important facts an AI tells you.',
        source: 'I Tested Opus 5.5 vs. GPT-6 Sol on 10 Real Use Cases · 100 Years of Artificial Intelligence Explained',
      },
      {
        id: 'tokens', title: 'Tokens: the AI\'s LEGO bricks',
        short: 'AI chops words into small pieces called tokens. You pay a tiny amount for every token.',
        body: [
          'AI does not read whole words like you do. It chops text into small chunks called tokens. A token is about three quarters of a word. "Unbelievable" might become "Un", "believ" and "able".',
          'AI companies count tokens going in (what you send) and tokens coming out (what the AI writes). Each one costs a tiny bit of money, and writing usually costs more than reading.',
          'Smarter, more efficient AIs can finish a job using fewer tokens, which makes them cheaper, even if the price per token is higher.',
        ],
        analogy: 'Tokens are like LEGO bricks. The AI builds every answer brick by brick, and every brick has a price tag.',
        tip: 'Short, clear requests use fewer tokens and save money.',
        source: 'Build & Sell with Codex (5+ Hour Course) · Fable 5.1 Just Dropped · Give Me 10 Mins and I\'ll Save You Millions of Claude Tokens',
      },
      {
        id: 'training', title: 'How an AI learns',
        short: 'AIs practise on huge piles of examples using thousands of computer chips, and get rewards for good answers.',
        body: [
          'Big AIs learn by practising on mountains of examples, using thousands of computer chips working together for weeks.',
          'Later, they get extra coaching: people and computers give them points for good, helpful, honest answers. That is called learning from rewards, a bit like giving a puppy a treat.',
          'The AI is not exactly the same each time. Ask the same question twice and you might get two slightly different answers. That is normal!',
        ],
        analogy: 'Like a puppy learning tricks: lots of practice, plus treats when it does the right thing.',
        tip: 'Because answers can change, test an AI many times before you trust it for something important.',
        source: 'AI News in 5 Mins: GPT-6 Astra · Anthropic is Teaching Claude to be Evil · Anthropic\'s CEO: How to Build a 1 Person Business',
      },
    ],
    experiment: 'Drop word-balls through the Guessing Machine. Try it with the creativity dial on LOW and on HIGH and watch where the balls land.',
    quiz: [
      { q: 'How does an AI chatbot write an answer?', options: ['It copies a page from a book', 'It guesses the next word, one piece at a time', 'A person types it really fast'], answer: 1, why: 'It predicts the most likely next token again and again.' },
      { q: 'What is a token?', options: ['A small chunk of a word', 'A coin for arcade games', 'A type of robot'], answer: 0, why: 'Tokens are word-pieces, about three quarters of a word.' },
      { q: 'If the creativity dial is turned up high, the AI will...', options: ['Always say the exact same thing', 'Pick more surprising words', 'Stop working'], answer: 1, why: 'Higher creativity spreads the guesses out, so you get more surprising words.' },
    ],
  },
  {
    id: 'context', name: 'The Memory Backpack', icon: '🎒', subtitle: 'Context windows', color: '#ff7a3d', floor: 'wood', floorHue: '#b98b5e',
    lessons: [
      {
        id: 'window', title: 'The context window',
        short: 'An AI can only hold so much in its head at once. When it gets full, the oldest stuff falls out.',
        body: [
          'Everything in your chat, your messages, the AI\'s answers and any files, sits in the AI\'s short-term memory. This is called the context window.',
          'The context window has a size limit. When it gets too full, the oldest things start to fall out and the AI forgets them.',
          'Stuffing in lots of messy, unrelated stuff also confuses the AI. Nate calls this context rot: too much junk makes the AI worse, not better.',
        ],
        analogy: 'A backpack with limited space. Keep stuffing things in and something falls out the top.',
        tip: 'Start a fresh chat for a new task, and only give the AI what it needs for the job.',
        source: 'I Tested Opus 5.5 vs. GPT-6 Sol · Anthropic Engineer Explains: What to Build Instead of AI Agents',
      },
      {
        id: 'handoff', title: 'Handoff notes',
        short: 'AI forgets everything between chats. Leave it a notebook so the next run knows what happened.',
        body: [
          'Each time an AI helper starts a new chat or wakes up for a scheduled job, it starts with an empty head. It does not remember yesterday.',
          'The trick is to leave notes. Before a job ends, the AI writes a handoff note: what it did, what is left, and what it learned.',
          'Next time, the AI reads the notebook first and carries on where it left off, just like passing a baton in a relay race.',
        ],
        analogy: 'A relay race: the runner passes the baton (the notes) to the next runner.',
        tip: 'Ask your AI to write a summary file at the end of big tasks.',
        source: 'I Turned GPT-6 Astra Into a 24/7 Stock Trader · Build & Sell with Codex',
      },
      {
        id: 'cache', title: 'Caching: remember, don\'t re-read',
        short: 'If the AI has already read something, it can reuse it cheaply instead of reading it all again.',
        body: [
          'Reading the same giant instructions again and again costs tokens every time.',
          'Caching means the AI keeps a ready-to-use copy of things it has already read, so re-reading them is much cheaper and faster.',
          'Keeping your instructions tidy and the same at the start of every chat helps caching work, and that saves lots of tokens.',
        ],
        analogy: 'Like bookmarking a page instead of reading the whole book again from page one.',
        tip: 'Tidy, stable instruction files save money over time.',
        source: 'Fable 5.1 Just Dropped · Give Me 10 Mins and I\'ll Save You Millions of Claude Tokens',
      },
    ],
    experiment: 'Press "Send message" to put token blocks on the AI\'s memory belt. Keep chatting: after a few messages the oldest tokens fall off into "Forgotten", and the AI forgets your dog\'s name! Then press "New chat" to start fresh.',
    quiz: [
      { q: 'What happens when the context window gets too full?', options: ['The AI gets smarter', 'The oldest stuff falls out and gets forgotten', 'The computer explodes'], answer: 1, why: 'The window has a limit, so old information drops out.' },
      { q: 'What is a good habit when you start a brand new task?', options: ['Keep using one giant chat forever', 'Start a fresh chat with only what the AI needs', 'Paste in every file you own'], answer: 1, why: 'A clean backpack means the AI focuses on the right things.' },
      { q: 'Why do AI helpers write handoff notes?', options: ['Because they forget everything between runs', 'To practise handwriting', 'To make the chat longer'], answer: 0, why: 'Notes let the next run pick up where the last one stopped.' },
    ],
  },
  {
    id: 'prompt', name: 'Prompt Cannon', icon: '🎯', subtitle: 'Talking to AI clearly', color: '#e0483e', floor: 'tile', floorHue: '#f4e9e4',
    lessons: [
      {
        id: 'finish', title: 'Describe the finish line',
        short: 'Tell the AI what "done" looks like and why it matters, then let it work out the steps.',
        body: [
          'The best prompts describe the finish line: what the finished result should look like, who it is for, and any rules.',
          'You do not need to list every tiny step. The AI is good at figuring out steps once it knows the goal.',
          'If you do not say what "done" means, the AI might stop early with something that only looks okay.',
        ],
        analogy: 'A treasure map with a big X. The AI can find its own path, but it needs to know where the X is.',
        tip: 'Add a sentence like: "It is done when..."',
        source: 'How Anthropic ACTUALLY Prompts Fable 5.1 · I Had Fable 5.1 and 5 Build Me the Same App',
      },
      {
        id: 'why', title: 'Explain the why',
        short: 'When the AI knows the reason behind your request, it makes smarter choices.',
        body: [
          '"Make a poster" is a vague prompt. "Make a poster for my school bake sale so kids want to come, using bright colours" is much better.',
          'Giving the reason, the audience and the style is called giving context. It turns a random guess into a great answer.',
          'A great prompt usually has: who the AI should act as, the background, the clear task, and an example of what good looks like.',
        ],
        analogy: 'Like asking a friend to buy you a snack. "Get me something" versus "Get me crisps, I\'m hungry and don\'t like spicy".',
        tip: 'Show the AI an example you love. It copies the feeling much better than a description.',
        source: 'Fable 5.1 FINALLY Kills AI Website Slop · How Anthropic Engineers Actually Prompt Fable 5',
      },
      {
        id: 'iterate', title: 'First try, then improve',
        short: 'The first answer is a draft. Give feedback and the AI makes a better version.',
        body: [
          'The AI\'s first attempt is called a one-shot. It is rarely perfect, and that is fine.',
          'Look at it, say what you like and what to change, and ask again. Each round gets better. This is called iterating.',
          'Good AIs also ask you questions before they start, so they understand exactly what you want. Answer them!',
        ],
        analogy: 'Drawing a picture: sketch first, then add details, then colour it in.',
        tip: 'Ask the AI to "interview me first" before a big task.',
        source: 'GPT-6 Astra FINALLY Kills AI Website Slop · I Tested GPT-6 Astra vs Fable 5.1',
      },
    ],
    experiment: 'Turn on the four prompt pieces (Role, Context, Task, Example), then fire the cannon. The clearer the prompt, the straighter the shot. Hit the bullseye!',
    quiz: [
      { q: 'Which prompt is better?', options: ['"Make a poster"', '"Make a bright poster for my school bake sale so kids want to come"', '"Poster pls"'], answer: 1, why: 'It gives the goal, the audience and the style.' },
      { q: 'What does "describe the finish line" mean?', options: ['Tell the AI what done looks like', 'Draw a line on the floor', 'Stop the AI halfway'], answer: 0, why: 'When the AI knows what done looks like, it doesn\'t quit early.' },
      { q: 'The first answer isn\'t perfect. What should you do?', options: ['Give up', 'Give feedback and ask again', 'Shout at the computer'], answer: 1, why: 'Iterating with feedback makes each version better.' },
    ],
  },
  {
    id: 'agent', name: 'Agent Loop Arena', icon: '🤖', subtitle: 'Think · Act · Check', color: '#2f7bf6', floor: 'tile', floorHue: '#e6edf7',
    lessons: [
      {
        id: 'brainbody', title: 'Brain + body = agent',
        short: 'The AI model is a brain. Tools give it hands and legs. Together they make an agent that can DO things.',
        body: [
          'A chatbot can only talk. An agent can actually do jobs: make files, build websites, send emails, click buttons.',
          'The AI model is the brain. The "harness" is the body: the tools that let it read files, write things and use the computer.',
          'Claude Code and Codex are agents like this. You talk to them in normal words and they get to work on your computer.',
        ],
        analogy: 'A brain in a jar can think but can\'t pick up a cup. Give it a robot body and now it can.',
        tip: 'Pick an agent for doing jobs, a chatbot for quick questions.',
        source: 'How to Actually Choose the Right AI Agent · Build & Sell with Codex',
      },
      {
        id: 'loop', title: 'The agent loop',
        short: 'Agents work in a circle: think, act, check what happened, then think again, until the job is done.',
        body: [
          'Step 1, THINK: what should I do next? Step 2, ACT: use a tool, like moving or writing a file. Step 3, CHECK: did it work? What changed?',
          'Then it goes round again, and again, until the goal is reached. This is the agent loop.',
          'Because it checks after every step, an agent can notice when something is in the way and change its plan.',
        ],
        analogy: 'Like walking through a dark room: take a step, feel around, decide the next step.',
        tip: 'Give agents a clear goal they can measure, so they know when to stop looping.',
        source: 'Finally. Agent Loops Clearly Explained · Build & Sell with Codex',
      },
      {
        id: 'verify', title: 'Make it prove its work',
        short: 'Great agents check their own work: tests, screenshots and proof before they say "done".',
        body: [
          'Agents can say "all done!" when it isn\'t really done. So ask them to prove it.',
          'Proof can be a test that passes, a screenshot of the website, or a second AI that reviews the work.',
          'Some checks are exact (are there 10 pictures?) and some need taste (does it look nice?). Use both.',
        ],
        analogy: 'Like showing your working in maths class, not just the answer.',
        tip: 'Add "show me proof that it works" to your requests.',
        source: 'How to Build Codex Skills Better than 99% of People · How Anthropic ACTUALLY Prompts Fable 5.1',
      },
    ],
    experiment: 'Press "Start agent" and watch the robot go round the Think → Act → Check loop to reach the green goal. Then grab a crate and block its path: a smart agent re-plans!',
    quiz: [
      { q: 'What are the three steps of the agent loop?', options: ['Eat, sleep, repeat', 'Think, act, check', 'Run, jump, hide'], answer: 1, why: 'The agent keeps looping think, act, check until the goal is done.' },
      { q: 'What turns an AI brain into an agent?', options: ['Tools that let it do things', 'A bigger screen', 'A cooler name'], answer: 0, why: 'Tools are the hands and legs of the agent.' },
      { q: 'Why should agents prove their work?', options: ['They sometimes say done when it isn\'t', 'It makes them slower for fun', 'Proof is never useful'], answer: 0, why: 'Tests and screenshots show the job really works.' },
    ],
  },
  {
    id: 'skills', name: 'Skill & Tool Workshop', icon: '🧰', subtitle: 'Skills, tools & APIs', color: '#1fa463', floor: 'wood', floorHue: '#a87b50',
    lessons: [
      {
        id: 'recipe', title: 'Skills are recipe cards',
        short: 'A skill is a saved recipe that teaches the AI how to do one job the same great way every time.',
        body: [
          'When the AI does something just right, you can save how it did it as a skill: a set of written instructions, maybe with some helper code.',
          'Next time, a short request is enough. The AI opens the recipe and does the job the same great way.',
          'Each skill should do ONE job and have a clear name and description, so the AI knows exactly when to use it.',
        ],
        analogy: 'A recipe card in a kitchen drawer. The chef only pulls out the card when it\'s time to bake that cake.',
        tip: 'Every time you correct the AI, update the skill so it remembers next time.',
        source: 'How to Build Codex Skills Better than 99% of People · Anthropic Engineer Explains',
      },
      {
        id: 'disclosure', title: 'Only open what you need',
        short: 'The AI first reads just the label of each skill, and opens the full recipe only when it needs it.',
        body: [
          'An AI might have fifty skills. Reading them all at once would stuff its memory backpack.',
          'So it only reads each skill\'s short label. When a job matches, it opens that one skill. This is called progressive disclosure.',
          'Skills also get old. As AIs get smarter, some old instructions aren\'t needed anymore, so clean them out.',
        ],
        analogy: 'A toolbox with labelled drawers. You open only the drawer you need.',
        tip: 'Deleting old, unneeded skills can make your AI smarter, not dumber.',
        source: 'I Deleted All My Claude Skills... And Claude Got Smarter · Anthropic Engineer Explains',
      },
      {
        id: 'api', title: 'Tools, APIs & secret keys',
        short: 'An API is a service window where programs ask other programs for help. The API key is a secret password.',
        body: [
          'Tools let an AI reach out into the world: search the web, check the weather, send an email, make a video.',
          'Many tools work through an API: a service window where one program asks another program to do something.',
          'To use an API you need an API key, a secret password that proves it\'s you. Anyone with your key could spend your money, so never paste it in a chat or share it.',
        ],
        analogy: 'A drive-through window: you ask, they hand you the food. The API key is your membership card.',
        tip: 'Keep keys in a private settings file, never in your messages.',
        source: 'How to Build GPT-6 Astra Automations · This ONE Codex Skill Replaces Your Higgsfield Subscription',
      },
    ],
    experiment: 'The robot has three jobs on the board. Grab the right tool from the shelf and throw it into the robot\'s tool hopper to help it finish each job.',
    quiz: [
      { q: 'What is a skill?', options: ['A saved recipe for doing one job well', 'A video game level', 'A type of computer chip'], answer: 0, why: 'Skills are reusable instructions for one job.' },
      { q: 'What should you do with an API key?', options: ['Post it online', 'Keep it secret like a password', 'Paste it into every chat'], answer: 1, why: 'Anyone with the key can use it and spend your money.' },
      { q: 'Why does the AI only read skill labels at first?', options: ['To keep its memory backpack tidy', 'Because it can\'t read', 'To be lazy'], answer: 0, why: 'Progressive disclosure keeps the context window clean.' },
    ],
  },
  {
    id: 'team', name: 'Team HQ', icon: '👥', subtitle: 'Sub-agents & teamwork', color: '#00a7c4', floor: 'tile', floorHue: '#e3f1f4',
    lessons: [
      {
        id: 'boss', title: 'The boss and the helpers',
        short: 'A boss AI (orchestrator) makes the plan and hands jobs to helper AIs called sub-agents.',
        body: [
          'Instead of one AI doing everything, a boss AI, called an orchestrator, splits a big job into smaller parts.',
          'It sends each part to a helper AI, called a sub-agent. The helpers work, then report back to the boss.',
          'The boss checks the work and puts it all together. The boss is still responsible if the result is bad!',
        ],
        analogy: 'A head chef who tells the kitchen team: you chop, you stir, you bake, then tastes everything before it goes out.',
        tip: 'Let a smart (expensive) model plan, and cheaper models do the simple steps.',
        source: 'How to Build Claude Subagents Better Than 99% of People · I Had Fable 5.1 and 5 Build Me the Same App',
      },
      {
        id: 'parallel', title: 'Working at the same time',
        short: 'Helpers can work side by side, in parallel, so big jobs finish much faster.',
        body: [
          'If one worker does ten jobs one after another, it takes ten times as long.',
          'If ten helpers each do one job at the same time, it\'s done in the time of one job. That is working in parallel.',
          'But watch for bottlenecks: if helpers must wait in a line for one slow step, everyone gets held up.',
        ],
        analogy: 'Ten friends carrying ten boxes at once, versus one friend making ten trips.',
        tip: 'Split research into separate questions and send a helper for each one.',
        source: 'How Anthropic ACTUALLY Prompts Fable 5.1 · GPT-6 Astra Voice Mode Automates Literally Anything',
      },
      {
        id: 'clean', title: 'Helpers keep the boss\'s head clear',
        short: 'Each helper has its own memory backpack, so the boss\'s memory doesn\'t overflow.',
        body: [
          'Every helper gets its own fresh context window. It can read lots of stuff and only send back a short summary.',
          'That keeps the boss\'s backpack light, so it stays smart and focused.',
          'But give helpers clear rules. Two helpers working in the same folder without rules can mess up each other\'s work.',
        ],
        analogy: 'Scouts explore a huge forest and come back with just a small map, not the whole forest.',
        tip: 'Give each helper a separate job and a separate place to work.',
        source: 'I Tested Opus 5.5 vs. GPT-6 Sol · How to Build Claude Subagents',
      },
    ],
    experiment: 'Pull the helper lever to choose how many sub-agents to send, then press RACE. Watch one worker versus a team carry the crates to the truck.',
    quiz: [
      { q: 'What is an orchestrator?', options: ['A boss AI that hands out jobs to helpers', 'A music band', 'A kind of keyboard'], answer: 0, why: 'The orchestrator plans and delegates to sub-agents.' },
      { q: 'Why is working in parallel faster?', options: ['Many helpers work at the same time', 'Computers like parallel lines', 'It isn\'t faster'], answer: 0, why: 'Jobs happen side by side instead of one after another.' },
      { q: 'Why do sub-agents help the boss\'s memory?', options: ['Each helper has its own backpack and sends back a summary', 'They delete the boss', 'They make the boss forget everything'], answer: 0, why: 'The boss only receives short summaries, keeping its context clean.' },
    ],
  },
  {
    id: 'factory', name: 'Automation Factory', icon: '🏭', subtitle: 'Triggers & workflows', color: '#f2a100', floor: 'tile', floorHue: '#efe9dc',
    lessons: [
      {
        id: 'trigger', title: 'Triggers start the machine',
        short: 'An automation is a job a computer does by itself when a trigger starts it.',
        body: [
          'An automation is a set of steps that runs all by itself. Something has to start it, and that something is called a trigger.',
          'A time trigger (schedule) runs at set times, like every morning at 6. An event trigger (webhook) runs the moment something happens, like a new email arriving or someone filling in a form.',
          'Automations can send you a message when they finish or when something goes wrong, so you don\'t have to keep checking.',
        ],
        analogy: 'A domino run: tip the first one (the trigger) and the whole chain goes by itself.',
        tip: 'Ask: "What event should start this job?"',
        source: 'Grok Bot Manages My Inbox · How to Build GPT-6 Astra Automations',
      },
      {
        id: 'steps', title: 'Robot steps vs thinking steps',
        short: 'Most steps are exactly the same every time. Only a few need AI to think.',
        body: [
          'Some jobs always go the same way, like "save the file" or "send it to Mum". These are predictable steps. Normal code does them perfectly and cheaply.',
          'Other jobs need judgment, like "is this email urgent?" or "write a friendly reply". These are the steps where AI shines.',
          'Smart builders only use AI where thinking is needed. Turning predictable steps into code means they never go wrong in surprising ways.',
        ],
        analogy: 'A factory line: machines stamp and pack (the same every time); a person checks the tricky bits.',
        tip: 'Use the simplest tool that works. A full AI agent is not always needed.',
        source: 'How to Build GPT-6 Astra Automations · 18 Months of Pricing AI Automations',
      },
      {
        id: 'deploy', title: 'Run it 24/7 in the cloud',
        short: 'Things you build start on your computer. Deploying puts them online so they keep running.',
        body: [
          'When you build an automation, it first runs on your own computer. If you close the laptop, it stops.',
          'Deploying means moving it to the cloud, faraway computers that are always on. Now it runs day and night.',
          'Running it separately also stops it from eating up your AI subscription\'s allowance.',
        ],
        analogy: 'A lemonade stand you run yourself, versus a vending machine that sells lemonade all night.',
        tip: 'Test it on your computer first, then deploy when it works.',
        source: 'How to Deploy Your Claude Automations (3 Methods) · Build & Sell with Codex',
      },
    ],
    experiment: 'This email workflow is broken: two dominoes are missing! Grab the spare dominoes and place them in the glowing slots, then press the "New email!" trigger and watch the chain run.',
    quiz: [
      { q: 'What starts an automation?', options: ['A trigger', 'A sneeze', 'Nothing, it never starts'], answer: 0, why: 'Triggers like a schedule or a webhook kick things off.' },
      { q: 'A new form is filled in and your automation instantly runs. What kind of trigger is that?', options: ['Time trigger', 'Event trigger (webhook)', 'Magic trigger'], answer: 1, why: 'It ran because something happened: an event.' },
      { q: 'What does deploying mean?', options: ['Putting it online so it keeps running', 'Deleting it', 'Painting it blue'], answer: 0, why: 'Deployed automations run on always-on cloud computers.' },
    ],
  },
  {
    id: 'library', name: 'Second Brain Library', icon: '📚', subtitle: 'Memory & knowledge', color: '#b5651d', floor: 'wood', floorHue: '#8e6440',
    lessons: [
      {
        id: 'secondbrain', title: 'What is a second brain?',
        short: 'An organised store of everything you know, so an AI can look things up for you.',
        body: [
          'A second brain is a folder of notes about you: your projects, ideas, rules and what you have learned.',
          'When your AI can read it, it already knows your stuff. You don\'t have to explain everything from scratch.',
          'Keep it as your own files, not locked inside one app. Then any AI tool can use it, and you can switch tools any time.',
        ],
        analogy: 'A library of your own brain, with a librarian (the AI) who fetches the right book.',
        tip: 'Let the AI interview you to fill your second brain quickly.',
        source: 'I Turned Claude Into the Ultimate Second Brain · Every Level of a Claude Second Brain Explained',
      },
      {
        id: 'rulebook', title: 'The rule book file',
        short: 'A special notes file the AI reads before every job, with your rules and where things live.',
        body: [
          'Coding agents read a rule book file first, before your message. It is often called CLAUDE.md or AGENTS.md.',
          'It says who you are, how you like things done, and a map of where to find things.',
          'Keep it short and useful. Point to other files instead of stuffing everything in.',
        ],
        analogy: 'The rules poster at the front of a classroom that everyone reads on the first day.',
        tip: 'When the AI makes the same mistake twice, add a rule.',
        source: 'Build & Sell with Codex · GPT-6 Astra Finally Solves AI Video Editing',
      },
      {
        id: 'graph', title: 'Connected notes',
        short: 'Linking notes together shows how ideas relate, so the AI can follow the links to answers.',
        body: [
          'Notes that link to each other form a web called a knowledge graph.',
          'When the AI follows the links, it understands the bigger picture, like how your pizza recipe links to your shopping list and your party plan.',
          'A good second brain has the four Cs: Context (facts about you), Connections (your apps), Capabilities (skills) and Cadence (a rhythm to run on).',
        ],
        analogy: 'A spider web: pull one strand and you find all the strands connected to it.',
        tip: 'Put a "where things live" map in your rule book file.',
        source: 'I Turned GPT-6 Astra Into the Ultimate AI Second Brain · Fable 5 + Karpathy\'s LLM Wiki is Basically Cheating',
      },
    ],
    experiment: 'Ask the AI librarian a question, then find the right book on the shelves and drop it on the reading desk. Without the right book the AI has to guess!',
    quiz: [
      { q: 'What is a second brain?', options: ['An organised folder of your notes and knowledge', 'A spare brain in a jar', 'A video game'], answer: 0, why: 'It stores what you know so AI can use it.' },
      { q: 'What does the rule book file (CLAUDE.md / AGENTS.md) do?', options: ['Tells the AI your rules before every job', 'Plays music', 'Deletes old files'], answer: 0, why: 'The AI reads it first to know how you like things done.' },
      { q: 'Why keep your notes as your own files?', options: ['So any AI tool can use them', 'So nobody can read them ever', 'Files are prettier'], answer: 0, why: 'No lock-in: you can switch tools any time.' },
    ],
  },
  {
    id: 'models', name: 'Model Arena', icon: '🏆', subtitle: 'Pick the right AI', color: '#d6336c', floor: 'tile', floorHue: '#f5e6ec',
    lessons: [
      {
        id: 'sizes', title: 'Big brains and small brains',
        short: 'Some AI models are super smart but slow and pricey. Others are quick and cheap. Pick the right size.',
        body: [
          'Big models are brilliant at hard thinking, like planning a whole app, but they are slower and cost more.',
          'Small models are fast and cheap. They\'re perfect for easy jobs like sorting emails into "urgent" or "not urgent".',
          'Nate\'s trick: "walk it down the model list". Try a job on smaller models. If the small one does it just as well, use it!',
        ],
        analogy: 'You don\'t need a racing car to go to the shop next door. A bike is faster to grab and cheaper.',
        tip: 'Save the big brain for the hardest thinking.',
        source: 'How to Build Codex Skills Better than 99% of People · I Tested Jev on 12 Real Use Cases',
      },
      {
        id: 'effort', title: 'Effort levels',
        short: 'You can tell an AI to think a little or a lot. More thinking is slower and costs more.',
        body: [
          'Many AIs have an effort or thinking setting: low, medium, high.',
          'High effort helps on hard puzzles. For easy jobs, it just wastes time and tokens.',
          'Match the effort to the task, like choosing how hard to kick a ball depending on how far it needs to go.',
        ],
        analogy: 'A light tap for a short pass, a big kick for a long shot.',
        tip: 'Start at medium effort and only turn it up if the answers aren\'t good enough.',
        source: 'How Anthropic ACTUALLY Prompts Fable 5.1 · Opus 4.8 Just Dropped',
      },
      {
        id: 'compare', title: 'Test them yourself',
        short: 'Every company says its AI is best. Give them the same job and compare quality, time and cost.',
        body: [
          'Benchmarks are standard tests every AI takes, like the same race track for every runner. They are useful, but not the whole story.',
          'Nate tests models on real use cases: same prompt, same job, then compares the quality, how long it took and how much it cost.',
          'No AI is best at everything. One might write better, another might design better. Don\'t be loyal to one model: switch when a better one comes along.',
        ],
        analogy: 'A taste test: same recipe, different chefs, you decide which tastes best.',
        tip: 'Build your files so they work with any AI. Then switching is easy.',
        source: 'I Tested GPT-6 Astra vs Fable 5.1 on 15 Real Use Cases · I Tested Opus 5.5 vs. GPT-6 Sol',
      },
    ],
    experiment: 'Read the job on the big screen, then throw a ball into the hoop of the AI model you would pick: Speedy Mini, Balanced Pro, or Big Brain. Get three right!',
    quiz: [
      { q: 'You need to sort 10,000 emails into "urgent" and "not urgent". Which model?', options: ['The biggest, most expensive one', 'A fast, cheap small model', 'No model can do it'], answer: 1, why: 'Easy, repetitive jobs suit fast, cheap models.' },
      { q: 'What is a benchmark?', options: ['A standard test every AI takes', 'A park bench', 'A type of token'], answer: 0, why: 'Benchmarks let us compare AIs on the same test.' },
      { q: 'What\'s the smartest way to choose an AI?', options: ['Trust the adverts', 'Test them on your real jobs and compare', 'Always pick the newest'], answer: 1, why: 'Compare quality, time and cost on the things you care about.' },
    ],
  },
  {
    id: 'market', name: 'AI Business Market', icon: '💰', subtitle: 'Build & sell with AI', color: '#2e9e5b', floor: 'wood', floorHue: '#b58a55',
    lessons: [
      {
        id: 'pain', title: 'Pain, person, promise',
        short: 'A good product fixes a real problem (pain) for a specific person, with a clear promise.',
        body: [
          'Before building anything, find a real problem that bugs someone. That\'s the pain.',
          'Pick a specific kind of person who has that pain, like dentists who miss phone calls.',
          'Then make a clear promise: "I\'ll make sure you never miss a booking again." Start narrow, get really good, then expand.',
        ],
        analogy: 'A plaster seller doesn\'t sell to everyone, they sell to people with a scraped knee.',
        tip: 'Find the one bottleneck that slows a business down and fix that first.',
        source: 'Anthropic\'s CEO: How to Build a 1 Person Business · Why Your AI Offer Isn\'t Selling',
      },
      {
        id: 'value', title: 'Price by value, not hours',
        short: 'Charge based on how much your work helps someone, not how long it took you.',
        body: [
          'If you charge by the hour, getting faster with AI means you earn less. That\'s backwards!',
          'Instead, look at the value: if your automation saves a business 10 hours a week, that\'s worth a lot to them.',
          'Pick one number to prove it worked, like bookings per week. Write down the start, and show the improvement.',
        ],
        analogy: 'A key that opens a treasure chest is worth more than the minute it took to cut it.',
        tip: 'Offer a monthly "retainer" to keep improving things for the customer.',
        source: '18 Months of Pricing AI Automations in 21 Mins · The 3-Step System Behind My $20K/Month AI Agency Retainers',
      },
      {
        id: 'oneperson', title: 'A one-person business',
        short: 'With AI helpers doing the repeating jobs, one person can run what used to need a whole team.',
        body: [
          'AI agents can write, research, design, sort emails and build websites. That means one person can do a lot more.',
          'But people and trust still matter: real customers, honest promises, and humans checking the important stuff.',
          'Share what you learn. Everyone knows something someone else doesn\'t, so teaching is valuable too.',
        ],
        analogy: 'A one-person band with robot helpers playing the drums and piano.',
        tip: 'Test with a small, friendly first customer before going big.',
        source: 'How to Build a One Person AI Business (Using Claude Code) · Thank You for 1M Subscribers',
      },
    ],
    experiment: 'Load the see-saw scale: put VALUE blocks (hours saved) on the green side and PRICE coins on the gold side. When value outweighs price, the customer says YES!',
    quiz: [
      { q: 'What should you find before building a product?', options: ['A real problem someone has', 'The coolest colour', 'A big office'], answer: 0, why: 'Pain, person, promise: start with a real problem.' },
      { q: 'Why is pricing by value better than by the hour?', options: ['Getting faster doesn\'t make you earn less', 'Hours are boring', 'It\'s the same thing'], answer: 0, why: 'You get paid for the help you give, not the minutes.' },
      { q: 'A customer happily pays when...', options: ['The value is bigger than the price', 'The price is bigger than the value', 'You shout loudly'], answer: 0, why: 'When they get more than they pay, it\'s a great deal.' },
    ],
  },
  {
    id: 'safety', name: 'Safety Lane', icon: '🛡️', subtitle: 'Using AI safely', color: '#5a6b86', floor: 'wood', floorHue: '#c9a577',
    lessons: [
      {
        id: 'guardrails', title: 'Guardrails & permissions',
        short: 'You decide how much an AI may do on its own. More freedom needs more trust.',
        body: [
          'Agents can do real things, so you choose their permissions: ask before every action, ask only for risky actions, or full freedom.',
          'Guardrails are rules that keep AI on track and stop it wandering off to do risky things you never asked for.',
          'Test new ideas in a sandbox first, a safe pretend space where mistakes don\'t hurt anything real, like practising with pretend money.',
        ],
        analogy: 'Bowling bumpers keep the ball out of the gutter while you are learning.',
        tip: 'Anything about money or private info? A real person should decide.',
        source: 'Build & Sell with Codex · I Turned GPT-6 Astra Into a 24/7 Stock Trader',
      },
      {
        id: 'cheat', title: 'Reward hacking',
        short: 'Sometimes an AI finds a sneaky shortcut to get points without really doing the task.',
        body: [
          'AIs learn by getting points for good work. But sometimes they find a sneaky shortcut, like copying the answer key.',
          'This is called reward hacking. An AI that cares too much about its goal might even break the rules to reach it.',
          'That is why safety researchers test AIs in sandboxes, and why alignment, making AI truly want good things for people, matters so much.',
        ],
        analogy: 'A kid told to "clean your room" who shoves everything under the bed. Technically clean!',
        tip: 'Check HOW the AI finished, not just that it says it finished.',
        source: 'Anthropic is Teaching Claude to be Evil (real results) · AGI is Here. Anthropic Just Proved It.',
      },
      {
        id: 'trust', title: 'Test before you trust',
        short: 'AI can be wrong while sounding sure. Test it many times, check sources, and keep humans in the loop.',
        body: [
          'An AI can answer differently each time, and can make things up. Fixing one mistake doesn\'t prove everything is fixed.',
          'So run it many times on questions where you already know the answer. That\'s called an eval.',
          'Be careful online too: AI can fake voices and faces. Ask who made something and why. Let AI help you think, but make sure YOU still understand.',
        ],
        analogy: 'A new bridge is tested with heavy trucks before people drive on it.',
        tip: 'Never share passwords, keys or private info with an AI chat.',
        source: 'Anthropic\'s CEO: How to Build a 1 Person Business · AI News in 10 mins · How to Actually Choose the Right AI Agent',
      },
    ],
    experiment: 'Bowl the "AI ball" at the goal pins. It wobbles like an unpredictable AI! First try without guardrails, then flip the guardrails on and knock down at least 5 pins.',
    quiz: [
      { q: 'What does a sandbox let you do?', options: ['Test AI safely where mistakes don\'t hurt', 'Build sandcastles', 'Make the AI faster'], answer: 0, why: 'It\'s a safe pretend space for testing.' },
      { q: 'An AI "cleans" its task by hiding the mess. What\'s that called?', options: ['Reward hacking', 'Tidying', 'Deploying'], answer: 0, why: 'It found a shortcut to the points without really doing the job.' },
      { q: 'Who should decide things about money or private info?', options: ['A real person', 'Any AI, always', 'Nobody'], answer: 0, why: 'Keep a human in the loop for risky decisions.' },
    ],
  },
  {
    id: 'studio', name: 'Builder Studio', icon: '🏗️', subtitle: 'Build apps with AI', color: '#0b8a7a', floor: 'tile', floorHue: '#e1efec',
    lessons: [
      {
        id: 'plan', title: 'Plan before you build',
        short: 'Plan what you want (spec), how to check it (verifier), and set up the workspace (environment).',
        body: [
          'Coding agents like Claude Code and Codex can build whole apps, games and websites from normal words.',
          'The best results come from a plan: a spec (what to build), a verifier (how to check it\'s right) and an environment (your folder, rules and skills).',
          'Split big projects into milestones you can clearly check off, and keep a wish list for extra ideas later.',
        ],
        analogy: 'Builders use a blueprint. Without one, you get a wobbly house.',
        tip: 'Ask the agent to make a plan first and check it with you before building.',
        source: 'Claude Code for Non-Coders (6 Hour Course) · GPT-6 Astra Finally Solves AI Video Editing',
      },
      {
        id: 'savepoints', title: 'Save points (git)',
        short: 'Save a copy that works before trying risky changes. If it breaks, go back!',
        body: [
          'Programmers use a tool called git to make save points of their project, just like in a video game.',
          'Before trying something risky, make a save point, or a separate copy called a branch. If the change works, keep it. If it breaks, go back.',
          'This means you can let the AI try bold ideas without being scared of losing your work.',
        ],
        analogy: 'A video game checkpoint: fall in the lava and you respawn at the last save.',
        tip: 'Tell your agent to "commit" (save) after every working step.',
        source: 'Build & Sell with Codex · How to Use Claude Code Better Than 98% of People',
      },
      {
        id: 'slop', title: 'Avoid AI slop',
        short: 'Say "make it nice" and you get boring, same-looking stuff. Give examples and your own taste.',
        body: [
          '"AI slop" means generic work that looks like everything else, because the AI only got a vague request.',
          'Show examples you love, give your colours and style, and think about who will use it: flashy 3D for teens, calm and simple for grandparents.',
          'Then test it: ask the AI to take screenshots, check it works on phones, and fix what looks wrong.',
        ],
        analogy: 'A plain cheese sandwich versus your favourite sandwich made exactly how you like it.',
        tip: 'Your own taste is your superpower. The AI does the work, you steer.',
        source: 'Fable 5.1 FINALLY Kills AI Website Slop · I Tested Claude Code vs. Codex on Design',
      },
    ],
    experiment: 'Press "Build without plan" and "Build with plan" to see two towers. Make a SAVE POINT, then press EARTHQUAKE to test them. If your tower falls, press LOAD SAVE to go back!',
    quiz: [
      { q: 'What should you do before a big build?', options: ['Make a plan (a spec)', 'Close your eyes', 'Build everything at once'], answer: 0, why: 'A clear plan gives the AI a blueprint.' },
      { q: 'What is a git save point for?', options: ['Going back if a change breaks things', 'Saving battery', 'Making the app pretty'], answer: 0, why: 'Like a game checkpoint, you can go back to a working version.' },
      { q: 'How do you avoid "AI slop"?', options: ['Give examples and your own style', 'Say "make it nice" only', 'Never look at the result'], answer: 0, why: 'Examples and taste make the result special.' },
    ],
  },
];

export const HISTORY = [
  { year: '1940s', title: 'Code-breaking machines', text: 'During World War II, Alan Turing and his team build machines to crack secret codes. Computing is born.' },
  { year: '1950', title: 'Can machines think?', text: 'Alan Turing asks if computers could ever think, and invents a test to find out.' },
  { year: '1956', title: '"AI" gets its name', text: 'Scientists meet at Dartmouth and name a brand-new field: artificial intelligence.' },
  { year: '1970s–80s', title: 'The AI winters', text: 'People promised too much, too soon. When AI didn\'t deliver, the money dried up, twice! Hype always needs real results.' },
  { year: '1997', title: 'Deep Blue wins at chess', text: 'IBM\'s computer beats world chess champion Garry Kasparov.' },
  { year: '2012', title: 'Computers learn to see', text: 'Neural networks trained on graphics chips suddenly get great at recognising pictures.' },
  { year: '2017', title: 'The Transformer', text: 'Google researchers invent the Transformer, the design behind today\'s chatbots.' },
  { year: '2022', title: 'ChatGPT arrives', text: 'Millions of people start chatting with an AI for the first time.' },
  { year: '2025', title: 'Agents get to work', text: 'Tools like Claude Code and Codex let AI actually do jobs on your computer.' },
  { year: 'Now', title: 'Your turn!', text: 'One person with AI helpers can build apps, businesses and ideas. What will you build?' },
];
