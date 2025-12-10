import type { Question } from '../types/index.js';

/**
 * Sample quiz questions for the game
 * These are stored on the backend and the correctAnswerId is never sent to clients
 */
export const sampleQuestions: Question[] = [
    {
        "id": "Q001",
        "text": "What is the primary, almost inevitable fate of a 'Temporary' or 'Just for this' script added to a production environment?",
        "options": [
            {
                "id": "A",
                "text": "It is celebrated for its efficiency and rewritten in Rust."
            },
            {
                "id": "B",
                "text": "It becomes a critical, undocumented dependency for the next five years."
            },
            {
                "id": "C",
                "text": "It automatically generates a JIRA ticket for its timely removal."
            },
            {
                "id": "D",
                "text": "It self-destructs exactly 24 hours after deployment."
            }
        ],
        "correctAnswerId": "B",
        "timeLimitMs": 30000
    },
    {
        "id": "Q002",
        "text": "In UX design, what does the term **'Dark Pattern'** most accurately describe?",
        "options": [
            {
                "id": "A",
                "text": "A sleek, black-themed interface that reduces eye strain."
            },
            {
                "id": "B",
                "text": "A design that intentionally misleads or tricks users into doing things they didn't intend."
            },
            {
                "id": "C",
                "text": "The latest trend in edgy, minimalist interface art."
            },
            {
                "id": "D",
                "text": "An unimplemented feature the development team secretly hopes the product owner forgets."
            }
        ],
        "correctAnswerId": "B",
        "timeLimitMs": 35000
    },
    {
        "id": "Q003",
        "text": "Scenario: You're fixing a bug reported with the priority **'P1 - Production Down'**. Upon inspection, you find the error is caused by a missing semicolon in a configuration file. What design principle has likely been violated, allowing such a trivial error to cause a catastrophic failure?",
        "options": [
            {
                "id": "A",
                "text": "The principle of 'Don't Repeat Yourself' (DRY)."
            },
            {
                "id": "B",
                "text": "The **'Resilience'** or **'Fault Tolerance'** principle."
            },
            {
                "id": "C",
                "text": "The **'YAGNI'** (You Aren't Gonna Need It) principle."
            },
            {
                "id": "D",
                "text": "The 'Principle of Least Astonishment' (POLA)."
            }
        ],
        "correctAnswerId": "B",
        "timeLimitMs": 40000
    },
    {
        "id": "Q004",
        "text": "Which of the following is **NOT** typically considered one of the three core pillars of **Object-Oriented Programming (OOP)**?",
        "options": [
            {
                "id": "A",
                "text": "Encapsulation"
            },
            {
                "id": "B",
                "text": "Polymorphism"
            },
            {
                "id": "C",
                "text": "Abstraction"
            },
            {
                "id": "D",
                "text": "Memoization"
            }
        ],
        "correctAnswerId": "D",
        "timeLimitMs": 25000
    },
    {
        "id": "Q005",
        "text": "What is the common **Agile** term for the meeting where the team demonstrates the completed work from the Sprint to stakeholders, often leading to a sudden, unexpected pivot?",
        "options": [
            {
                "id": "A",
                "text": "The Stand-up (Daily Scrum)"
            },
            {
                "id": "B",
                "text": "The Sprint Retrospective"
            },
            {
                "id": "C",
                "text": "The Sprint Planning Meeting"
            },
            {
                "id": "D",
                "text": "The **Sprint Review** (or Sprint Demo)"
            }
        ],
        "correctAnswerId": "D",
        "timeLimitMs": 30000
    },
    {
        "id": "Q006",
        "text": "True or False: The optimal solution to most performance bottlenecks is always to add more hardware (CPU, RAM).",
        "options": [
            {
                "id": "A",
                "text": "True (The 'throw money at the problem' approach is always valid)."
            },
            {
                "id": "B",
                "text": "False (Optimization, caching, or better algorithms are often more effective/cost-efficient)."
            }
        ],
        "correctAnswerId": "B",
        "timeLimitMs": 20000
    },
    {
        "id": "Q007",
        "text": "When a designer says a UI component needs to be **'Affordant'**, what do they primarily mean?",
        "options": [
            {
                "id": "A",
                "text": "It must be budget-friendly to implement."
            },
            {
                "id": "B",
                "text": "Its appearance clearly suggests its function (e.g., a button looks clickable)."
            },
            {
                "id": "C",
                "text": "It uses the latest CSS grid and flexbox features."
            },
            {
                "id": "D",
                "text": "It can be easily customized with new color schemes."
            }
        ],
        "correctAnswerId": "B",
        "timeLimitMs": 35000
    },
    {
        "id": "Q008",
        "text": "Which software architecture style is characterized by a single, tightly-coupled codebase, often leading to 'the one change that requires redeploying everything'?",
        "options": [
            {
                "id": "A",
                "text": "Microservices"
            },
            {
                "id": "B",
                "text": "Event-Driven Architecture (EDA)"
            },
            {
                "id": "C",
                "text": "Serverless Functions"
            },
            {
                "id": "D",
                "text": "**Monolith**"
            }
        ],
        "correctAnswerId": "D",
        "timeLimitMs": 25000
    },
    {
        "id": "Q009",
        "text": "What is the common, witty term for the phenomenon where, when a new bug is reported, developers claim, 'It works on my machine!'?",
        "options": [
            {
                "id": "A",
                "text": "The DevOps Dream"
            },
            {
                "id": "B",
                "text": "**The 'Works On My Machine' Fallacy**"
            },
            {
                "id": "C",
                "text": "The QA Conspiracy Theory"
            },
            {
                "id": "D",
                "text": "The Docker Deployment Standard"
            }
        ],
        "correctAnswerId": "B",
        "timeLimitMs": 20000
    },
    {
        "id": "Q010",
        "text": "In version control (e.g., Git), what command is used to record changes to the local repository, often with a humorous or apologetic message?",
        "options": [
            {
                "id": "A",
                "text": "git merge"
            },
            {
                "id": "B",
                "text": "git push"
            },
            {
                "id": "C",
                "text": "git checkout"
            },
            {
                "id": "D",
                "text": "git commit"
            }
        ],
        "correctAnswerId": "D",
        "timeLimitMs": 20000
    }
];

export default sampleQuestions;
