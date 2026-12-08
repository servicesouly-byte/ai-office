A virtual office run by AI employees

I want you to build with me, starting from an empty folder, a 3D virtual office for my company whose employees are AI agents that carry out real tasks. The picture I am aiming for: I send a request from WhatsApp ("Build a website for a restaurant and a short video that introduces it"), the executive assistant plans it and hands it to the departments, the employees carry it out inside a GitHub repository, nothing is accepted without my approval, and then I receive a report with the site and the video. I watch all of it happen in front of me in the office, in a form that can be filmed for Instagram and YouTube.

This file is the full specification: the picture, then the project structure, then the data model, then how to build each part over six phases, then the mistakes people make the first time they build this. Read all of it before you write any code.

My details

- Company name: [write your company's name]
- What it does: [example: websites, apps and digital marketing]
- Departments: Engineering, Design, Marketing, Sales
- The office's look and place: [example: a building in the style of my old city, or a modern office in a tower]
- Interface language: [example: Arabic, right to left]
- Language you talk to me in: [example: Arabic]
- My programming experience: [none / some / programmer]

If a line above is still in square brackets, ask me about it before you start. Always explain things to me at the level of experience written above, and in the language written above.

How we work together

- The project is large and cannot be built in one session. Build it in the six phases below, in order. Every phase ends in something that runs: run it yourself first and make sure of it, then tell me exactly how to run it and what I should see, and wait for my word before the next phase.
- Keep a file named PROGRESS.md: where we are, the decisions you took and why, and what is left. Update it at the end of every phase. The work will span several sessions and a new session starts with no memory, so that file together with this specification is what you will continue from.
- From the second phase on you need keys and accounts from me (an AI provider, then Meta, then GitHub, then Docker). Do not ask for any of them before its phase. When you need one, explain step by step where I get it and where I put it. Read the service's current documentation before you explain and before you write the integration, because its dashboards and limits change.
- Ask me before anything that costs money, creates something on my accounts, or publishes something to the public. Anything else, decide yourself and tell me what you decided.
- For every outside service, write tests that run against a mock server for it, so we can check the work without spending credit.
- The structure and names below are what the original project was built with and proved to work. Follow them. If you see a better alternative for one of them, tell me the reason before you adopt it.

1. The whole picture

The people. The CEO (that is me: a character that stands for me, types the commands and is shown the approvals, and is not driven by a model), an executive assistant, and for every department a manager and three specialists. With four departments that is 18 characters. Every employee has a name, a title, a role and skills, and a work status that shows on them: available, analysing, working, in a meeting, moving, waiting for approval. Choose names and titles that suit what the company does and show them to me before you fix them.

The office. A 3D scene in an isometric view: the CEO's office, the assistant's desk, a room for every department in its own colour (four desks facing each other), and a meeting room with a screen. The employees walk between their seats, meet, and hand work over to each other. Around the scene is an interface: a chat with the assistant, a task board with live progress, a window for every employee (role, tasks, work log, results, direct messages), an "Approve / Reject" card, and then the final report.

Two modes, one simulation. Demo mode plays scenarios written in advance, with no internet and no keys, for trying things out and for filming. Live mode carries out real tasks with AI. The most important decision in the build: the office has one state (where each employee is, what they are doing, which task is with whom). The scene draws it and the interface shows it, and a written scenario and a real task both drive it with the same steps. That is how a real task appears in the office without a second set of code, and how an earlier task can be replayed from its files at no new cost.

A rule that is never broken. Everything demo mode produces is labelled "Illustrative example" wherever it appears, and everything live mode produces is labelled "Real result" (both in the interface language). Work that was not done is never shown as done, and no employee writes in a report that they published, sent or paid for something they did not.

2. Project structure

The stack: React and TypeScript for the interface, Three.js for the scene, Tailwind with the direction and a font that suit the interface language, esbuild or Vite for the build, a Node.js server without a framework (Node's own modules and fetch), Playwright for the tests, Docker for the employees' work environment. Keep the packages few: every extra package is one more thing that breaks on my machine.

The interface and the simulation:

- src/data/departments.ts: the departments. Each has an id, a name, a short name, a colour and the place of its room on the plan. With them goes the department exec for the CEO and the assistant.
- src/data/agents.ts: the employees (see the data model).
- src/data/layout.ts: the plan of the office in metres: the floor, the rooms, the desks, every employee's seat and the way it faces, the meeting room's seats and who sits where, and the spot where the assistant stands in front of the CEO's desk when she presents an approval.
- src/shared/ai.ts: the AI logic shared by the browser and the server: the instructions of the planner, the employee and the report writer, the call to the model, and the cleaning of the plan. Plain TypeScript with fetch, no DOM and no Node APIs, so it runs in both places.
- src/sim/store.ts and src/sim/types.ts: the one state of the office, and subscribing to its changes.
- src/sim/director.ts: the "director" that plays a list of steps in simulation time.
- src/sim/scenarios/: the demo scenarios, each a file that returns a list of steps, with helpers.ts for shorthands to write them.
- src/sim/controller.ts: the actions the interface calls: start a scenario, send a command, pause and resume, speed, approve and reject, select an employee.
- src/sim/live.ts: live mode from the browser alone, with a key entered in the settings, for trying it without a server.
- src/sim/serverBridge.ts: the connection to the server. It receives the events of a real task and turns them into steps for the director, and it replays a stored task.
- src/engine/: the scene. office builds the furniture and the rooms from the plan, world holds the characters with their movement and statuses, nav finds paths, then camera, effects, and the drawing layer in Three.js.
- src/ui/: the top bar, the chat and direct messages panel, the tasks, communication and log panel, the employee window, the approval card, the final report, recording mode, the settings, the task archive, and a task's outputs (site preview and video).

The server:

- server/index.ts: HTTP, live updates (SSE), the routes, and serving the interface's files.
- server/config.ts: reads .env once and gives the other files settings with clear types.
- server/orchestrator.ts: the orchestrator: a plan, then the tasks in their order, then an approval, then a report.
- server/storage.ts: stores every task as plain files.
- server/models.ts: which model does which kind of work (writing, reading repositories, code) and for which department.
- server/whatsapp.ts: the webhook, outgoing messages and notifications.
- server/dm.ts and server/dmTools.ts: direct messages with the employees, and the reading tools they answer questions about the projects with.
- server/github.ts: a small GitHub REST client built on fetch.
- server/access.ts: every employee's rights and the paths they may change.
- server/agentWorker.ts: the employee at work inside a repository, through tool calls.
- server/portfolio.ts: the company's projects as GitHub describes them, read only.
- server/sandbox.ts: a Docker container for every task.
- server/studio.ts: looking at a page and rendering a video, inside the container.
- server/preview.ts: the server that previews the sites the employees built.

And the rest:

- tests/: interface tests in the browser, server tests against mock servers for the model, Meta and GitHub, and work environment tests on a real Docker.
- docs/: a WhatsApp setup guide and a GitHub guide, written for me step by step.
- data/: runs/ and dm/, kept out of git.
- .env.example: every setting with its explanation.

3. Data model

The employee

interface AgentDef {
  id: string;
  name: string;
  title: string;
  dept: DeptId;
  kind: 'human' | 'assistant' | 'manager' | 'specialist';
  gender: 'm' | 'f';
  role: string;
  skills: string[];
  look: Look;
}

id is a short latin identifier used everywhere (the plan, the branches, the files). role is one sentence saying what they do in the company; it goes into their instructions together with skills when they work. look is how they appear in the scene: skin, hair and clothing colours. Their changing state while working is kept apart from their definition: the status, the task they hold, their progress, their speech bubble and their log.

The state of the office

One object in store, read by the scene and the interface:

- The mode (demo or live), the run state (idle, running, paused, finished), the speed, and the simulation time.
- The scenario being played, and the caption shown at the bottom of the screen.
- Every employee's state, the list of tasks, the messages between employees, and the CEO's chat with the assistant.
- The approvals, the final report, who the camera is following, and the selected employee.
- Interface settings: recording mode, the frame's aspect ratio, automatic approval, quality.
- The state of the connection to the server, and the direct messages.

And the task as the office shows it:

interface Task {
  id: string;
  title: string;
  detail?: string;
  dept: DeptId;
  assignee: string;
  assignedBy: string;
  status: 'planned' | 'assigned' | 'in_progress' | 'done' | 'blocked';
  progress: number;
  output?: { title: string; summary: string; bullets?: string[]; content?: string; file?: string };
  source: 'demo' | 'live';
}

The director's steps

A scenario and a real task are both a list of these steps:

type Beat =
  | { t: 'caption'; text: string; sub?: string }
  | { t: 'ceoType'; text: string }
  | { t: 'ea'; text: string }
  | { t: 'say'; who: string; to?: string; text: string }
  | { t: 'status'; who: string | string[]; status: AgentStatus }
  | { t: 'walk'; who: string[]; to: 'meeting' | 'home' | 'ceo' | { near: string }; wait?: boolean }
  | { t: 'plan'; tasks: TaskDef[] }
  | { t: 'assign'; task: string; from: string }
  | { t: 'brief'; from: string; to: string[] }
  | { t: 'work'; task: string; dur: number; live?: () => Promise<Deliverable> }
  | { t: 'handoff'; from: string; to: string; text: string }
  | { t: 'join'; tasks: string[] }
  | { t: 'approval'; title: string; details: string; by: string; walk?: boolean }
  | { t: 'report'; build: () => Report }
  | { t: 'fx'; kind: string }
  | { t: 'focus'; who: string }
  | { t: 'wait'; dur: number };

work steps run in parallel, join waits for particular tasks to end, and approval stops the progress until I decide. In live mode a work step carries a promise (live) that brings the real output, so the employee stays "working" in the scene until it arrives.

The real task on the server

interface Run {
  id: string;
  command: string;
  source: 'web' | 'whatsapp' | 'github';
  status: 'planning' | 'running' | 'awaiting_approval' | 'summarizing' | 'completed' | 'failed' | 'cancelled';
  plan?: { reply: string; summary: string };
  tasks: RunTask[];
  approval?: { id: string; title: string; details: string; status: 'pending' | 'approved' | 'rejected' };
  report?: { title: string; summary: string; highlights: string[]; nextSteps: string[] };
  files: string[];
  events: RunEvent[];
}

interface RunTask {
  id: string;
  title: string;
  brief: string;
  assignee: string;
  dept: DeptId;
  after: string[];
  repo?: string;
  status: 'planned' | 'in_progress' | 'done' | 'failed';
  output?: { title: string; summary: string; bullets: string[]; content: string; handoff?: string };
  file?: string;
  attachments?: { file: string; title: string; kind: 'video' | 'image' | 'file' }[];
  github?: { repo: string; branch?: string; commits: object[]; pullRequest?: object; denied: string[] };
}

And the events the server broadcasts, numbered and stored inside the task itself:

run.started, run.planned, task.started, task.activity, task.done, task.failed, approval.requested, approval.resolved, github.merged, run.summarizing, run.completed, run.failed, run.cancelled.

Storing the events is what makes replay possible: the office acts the task out again from its events without a new call to the model.

What the model returns

Every call to the model asks for JSON in a set shape, and the answer is cleaned before it is used.

The plan:

{"reply": "", "summary": "", "tasks": [{"title": "", "assignee": "", "brief": "", "after": [0], "repo": "owner/name"}], "approval": {"title": "", "details": ""}, "newRepo": {"name": "", "description": "", "private": true}}

An employee's output:

{"title": "", "summary": "", "bullets": [""], "content": "Markdown", "handoff": ""}

The final report:

{"title": "", "summary": "", "highlights": [""], "nextSteps": [""]}

4. The phases

Phase 1: the office and demo mode (no key at all)

1. Set the project up: the commands dev, build, test and typecheck, and the text direction and font of the interface language from the first line of the interface.
2. Write the data: the departments, then the employees (and show me the names), then the plan of the office with a seat for every employee.
3. Build the simulation before the drawing. store is one state with subscription. world keeps for every character its position, its destination, its path, whether it is seated, and its status. nav is a grid over the office floor on which the cells of walls and furniture are marked, an A* search over it, and then smoothing of the path by line of sight, so nobody walks through a wall or a desk. Everything advances in simulation time (the time step multiplied by the speed), so pausing and speeding up are exact.
4. Draw the scene with Three.js: an isometric camera that moves smoothly (drag, zoom toward the pointer, rotate, and back to the whole view). The furniture and the characters are drawn from lists that office and world fill, so the simulation stays the source of truth and the drawing is a layer over it. That is what lets the whole look change in phase six without touching the logic. Simple characters made of basic shapes are enough here. An employee is selected by clicking them in the scene. Speech bubbles are HTML elements over the scene, placed from the positions of their owners.
5. Write the director and the steps as in the data model, with the visible passing of a task from the assistant to a manager to an employee.
6. Build the interface: the top bar (mode, play, speed), the chat, the task board, the employee window with its tabs, the approval card, the final report.
7. Write at least one complete scenario that suits what my company does: a command from the CEO, the assistant splits it, a meeting of the managers in the meeting room, handing out, parallel work and handovers between employees, the assistant walking to the CEO's desk with the approval request, then the report. A free command typed in demo mode plays the nearest scenario, with a plain note that it is a scenario prepared in advance.
8. Recording mode: it hides the panels, shows an exact 16:9 or 9:16 frame, the camera follows whoever starts working, short captions sit at the bottom of the screen, the controls disappear after a few seconds without mouse movement, there are keyboard shortcuts, and an "automatic approval" option for someone filming alone.
9. Quality that adapts to the machine: measure the time it takes to draw a frame, and when it grows, lower the effects and then the drawing resolution. Many machines have a weak integrated graphics card.
10. Browser tests: start-up, WebGL health and text direction, selecting a character by clicking, the employee window, playing the scenario to the report while pressing the real approve button, pause, resume and speed, recording mode, and a console free of errors.

Done when: one command opens the office in the browser, the scenario reaches the report, and the tests pass.

Phase 2: the server and live mode

1. src/shared/ai.ts. One call to the model in the OpenAI format (/chat/completions, asking for JSON), with the address, the key and the model's name coming from the settings, so it works with OpenAI, DeepSeek and the like. If the answer is not valid JSON, take the first object in it, and if that fails, raise a clear error in the interface language.
2. The planner's instructions (the assistant): the team list built from the employees' data (id, name, title, department, skills), then the rules: from one task to eight according to the size of the request, every task produces a written output that can be used, a task goes to an employee the CEO named, after holds the numbers of the tasks that must come first, and approval is one decision that really matters (a budget, a publication, an outside commitment) or nothing.
3. Clean the plan before using it: eight tasks at most, an employee who does not exist is replaced by one named in the task or by a specialist of the department it mentions, and after points only to earlier tasks.
4. The employee's instructions: their name, title, department, role and skills, then: do the task now and hand over the complete output, not a description of what you would do, and do not claim any action outside the text. They are given, shortened, the outputs of the colleagues their task builds on. And the report writer's instructions: add no achievement that is not in the outputs.
5. The server. The keys are in .env and never reach the browser. An access token is generated and printed with the link at start-up; the browser stores it and removes it from the address bar. The server listens on this machine only unless I change that.
6. The routes: GET /api/health, GET /api/events (SSE), GET and POST /api/runs, GET /api/runs/<id>, POST /api/runs/<id>/approval, POST /api/runs/<id>/cancel, a task's files, and /api/dm/<agent> for direct messages.
7. The orchestrator. It starts the task in the planning status and calls the planner, then starts every task whose earlier tasks are complete, three at a time at most. For every task: the start event, the call to the employee, the output saved as a Markdown file, the done event. A task that failed does not start the tasks that depend on it. After them comes the approval request, if there is one, and it waits for my decision from the office or from WhatsApp, then the report. Cancelling cuts the calls in progress.
8. Storage: a folder for every task holding run.json, a file for every outp
