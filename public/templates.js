// Ready-made goals. Copy the shape below to add your own.
// Add "weekly": 3 for a goal done three times a week on any days.
export const TEMPLATES = [
 {
  "name": "Cybersecurity roadmap",
  "target": 120,
  "milestones": [
   {
    "name": "Linux and your hacking lab (weeks 1-3)",
    "tasks": [
     {
      "name": "Introduction and set-up",
      "note": "What Linux is; distributions (Ubuntu, Debian, Kali); virtual machines; installing VirtualBox and Kali; snapshots; NAT and host-only networks"
     },
     {
      "name": "Finding your way around",
      "note": "The shell and prompt; the filesystem tree (/etc, /var, /home, /tmp); absolute and relative paths; hidden files; man pages and --help"
     },
     {
      "name": "Files and text",
      "note": "Creating, copying, moving, deleting; viewing files; editing with nano or vim; searching; pipes and redirection"
     },
     {
      "name": "Users and permissions",
      "note": "Users and groups; root and sudo; read, write, execute; numeric modes such as 640; SUID and SGID; /etc/passwd and /etc/shadow"
     },
     {
      "name": "Processes, services and packages",
      "note": "Viewing and stopping processes; systemd; cron jobs; apt; environment variables; logs in /var/log and journalctl"
     },
     {
      "name": "Remote access and Bash",
      "note": "SSH and key pairs; scp; variables, loops, conditions and arguments in Bash scripts"
     },
     {
      "name": "Lab: Install Kali in VirtualBox, take a snapshot, then break and restore it",
      "note": ""
     },
     {
      "name": "Lab: Finish Bandit levels 0-20",
      "note": ""
     },
     {
      "name": "Lab: Write a Bash script that lists failed SSH logins from a log file",
      "note": ""
     },
     {
      "name": "Checkpoint: You can solve Bandit level 15 without a walkthrough and explain what chmod 640 does.",
      "note": ""
     }
    ]
   },
   {
    "name": "Networking (weeks 4-6)",
    "tasks": [
     {
      "name": "Models and addressing",
      "note": "OSI and TCP/IP models; MAC and IP addresses; IPv4 and IPv6; subnet masks and CIDR; public and private ranges"
     },
     {
      "name": "Moving traffic",
      "note": "Switches, routers, gateways; ARP; routing; NAT; VLANs"
     },
     {
      "name": "Transport",
      "note": "TCP three-way handshake and flags; UDP; ports and sockets"
     },
     {
      "name": "Core services",
      "note": "DNS records and lookups; DHCP; HTTP and HTTPS; SSH; FTP; SMTP; SMB"
     },
     {
      "name": "Network defences",
      "note": "Firewalls and rules; VPNs; proxies; segmentation; IDS and IPS"
     },
     {
      "name": "Seeing the network",
      "note": "Packet capture in Wireshark; display filters; Nmap host discovery, port, service and version scans"
     },
     {
      "name": "Common attacks and fixes",
      "note": "ARP spoofing, DNS spoofing, sniffing, man-in-the-middle; fixed with TLS, segmentation and port security"
     },
     {
      "name": "Lab: Capture a TCP handshake and a DNS lookup in Wireshark and label each step",
      "note": ""
     },
     {
      "name": "Lab: Split a /24 network into four subnets by hand",
      "note": ""
     },
     {
      "name": "Lab: Scan your lab VM, close one open port with ufw, then scan again to prove it",
      "note": ""
     },
     {
      "name": "Checkpoint: You can explain everything that happens between typing a URL and seeing the page.",
      "note": ""
     }
    ]
   },
   {
    "name": "Security core, cryptography and scripting (weeks 7-9)",
    "tasks": [
     {
      "name": "Principles",
      "note": "Confidentiality, integrity, availability; least privilege; defence in depth; zero trust"
     },
     {
      "name": "Threats and risk",
      "note": "Threat actors; malware types; phishing and social engineering; CVE and CVSS; likelihood and impact; the cyber kill chain"
     },
     {
      "name": "Identity",
      "note": "Authentication and authorisation; MFA; sessions; OAuth 2.0 and OpenID Connect; role-based access"
     },
     {
      "name": "Cryptography",
      "note": "Hashing and encryption; symmetric (AES) and asymmetric (RSA, ECC) keys; digital signatures; certificates and TLS; salts, bcrypt and Argon2"
     },
     {
      "name": "Crypto mistakes",
      "note": "Weak hashes, ECB mode, reused nonces, hard-coded keys; how to correct each one"
     },
     {
      "name": "Python for security",
      "note": "Requests, sockets, files and JSON; parsing logs; a basic port scanner; calling APIs"
     },
     {
      "name": "Law and ethics",
      "note": "Written permission; scope; rules of engagement; responsible disclosure; Kenya's Computer Misuse and Cybercrimes Act"
     },
     {
      "name": "Lab: Write a Python port scanner and compare it with Nmap",
      "note": ""
     },
     {
      "name": "Lab: Finish CryptoHack's introductory challenges",
      "note": ""
     },
     {
      "name": "Lab: Hash the same password with MD5 and Argon2 and measure the difference in speed",
      "note": ""
     },
     {
      "name": "Checkpoint: You can explain hashing versus encryption, and choose the right way to store passwords.",
      "note": ""
     }
    ]
   },
   {
    "name": "Web application hacking (weeks 10-15)",
    "tasks": [
     {
      "name": "HTTP and Burp Suite",
      "note": "Methods, headers, status codes; cookies and sessions; same-origin policy and CORS; Burp Proxy, Repeater, Intruder and Decoder"
     },
     {
      "name": "Mapping the target",
      "note": "Finding pages, parameters and hidden files; reading JavaScript; identifying the technology used"
     },
     {
      "name": "Broken access control",
      "note": "IDOR; horizontal and vertical privilege escalation; missing function-level checks"
     },
     {
      "name": "Injection",
      "note": "SQL injection (union, error-based, blind); NoSQL; command injection; template injection"
     },
     {
      "name": "Client-side attacks",
      "note": "Reflected, stored and DOM XSS; CSRF; clickjacking; open redirects"
     },
     {
      "name": "Authentication flaws",
      "note": "Brute force; weak resets; MFA bypass; JWT and OAuth mistakes"
     },
     {
      "name": "Server-side attacks",
      "note": "SSRF; path traversal; file upload; XXE; insecure deserialisation"
     },
     {
      "name": "APIs and logic",
      "note": "Mass assignment; excessive data exposure; rate limits; race conditions; GraphQL; business logic"
     },
     {
      "name": "AI features",
      "note": "Prompt injection; unsafe handling of model output; giving a model too many permissions"
     },
     {
      "name": "Lab: Solve 80+ PortSwigger labs across at least 10 topics",
      "note": ""
     },
     {
      "name": "Lab: Complete the 1- to 3-star Juice Shop challenges",
      "note": ""
     },
     {
      "name": "Lab: For every flaw, write three lines: cause, impact, fix",
      "note": ""
     },
     {
      "name": "Checkpoint: You can solve Practitioner-level PortSwigger labs without reading the solution.",
      "note": ""
     }
    ]
   },
   {
    "name": "Fixing: secure coding and code review (weeks 16-18)",
    "tasks": [
     {
      "name": "Preventing injection and XSS",
      "note": "Parameterised queries; input validation; output encoding; safe template use; Content Security Policy"
     },
     {
      "name": "Safe login and access",
      "note": "Password hashing; secure cookies; session expiry; token rotation; server-side authorisation on every request"
     },
     {
      "name": "Safe configuration",
      "note": "Security headers; CORS; error handling; rate limiting; secrets in a vault, not in code"
     },
     {
      "name": "Threat modelling",
      "note": "Data flow diagrams; trust boundaries; STRIDE; ranking risks"
     },
     {
      "name": "Code review",
      "note": "Tracing input from source to sink; reviewing authentication code; using ASVS as a checklist"
     },
     {
      "name": "Automated checks",
      "note": "SAST, DAST, dependency and secret scanning; removing false positives; failing a build on serious findings"
     },
     {
      "name": "Patching",
      "note": "Confirming the flaw; fixing the root cause; writing a regression test; retesting"
     },
     {
      "name": "Lab: Threat model one app you have built",
      "note": ""
     },
     {
      "name": "Lab: Fix five Juice Shop flaws in your own fork and add a test for each",
      "note": ""
     },
     {
      "name": "Lab: Add Semgrep and Trivy to a GitHub Actions workflow",
      "note": ""
     },
     {
      "name": "Checkpoint: Given a vulnerable function, you can exploit it, fix it and write a test that proves the fix.",
      "note": ""
     }
    ]
   },
   {
    "name": "Network and system penetration testing (weeks 19-23)",
    "tasks": [
     {
      "name": "Methodology",
      "note": "Scope; reconnaissance; scanning; exploitation; post-exploitation; clean-up; reporting; PTES"
     },
     {
      "name": "Reconnaissance",
      "note": "Passive and active research; subdomains; exposed services; keeping organised notes"
     },
     {
      "name": "Enumerating services",
      "note": "SMB, FTP, SSH, SMTP, SNMP, NFS, databases and web servers"
     },
     {
      "name": "Vulnerability assessment",
      "note": "Matching versions to CVEs; scanners; checking false positives; ranking by real risk"
     },
     {
      "name": "Exploitation",
      "note": "Metasploit basics; reading and adapting public exploits safely; reverse and bind shells; password attacks"
     },
     {
      "name": "Linux privilege escalation",
      "note": "Sudo rules; SUID files; cron jobs; writable files; capabilities; kernel flaws"
     },
     {
      "name": "Pivoting",
      "note": "SSH tunnels; port forwarding; reaching a second network"
     },
     {
      "name": "Hardening",
      "note": "Patching; removing services; SSH hardening; least privilege; CIS Benchmarks; verifying with Lynis"
     },
     {
      "name": "Lab: Compromise 8-10 VulnHub machines and write up each one",
      "note": ""
     },
     {
      "name": "Lab: Complete Vulnversity and Blue on TryHackMe",
      "note": ""
     },
     {
      "name": "Lab: Harden one machine you hacked, then try the same attack again",
      "note": ""
     },
     {
      "name": "Checkpoint: You can root an easy machine you have never seen, without a walkthrough, in a day.",
      "note": ""
     }
    ]
   },
   {
    "name": "Windows and Active Directory (weeks 24-26)",
    "tasks": [
     {
      "name": "Windows basics",
      "note": "File system; registry; services; users and groups; UAC; Event Viewer; Defender"
     },
     {
      "name": "PowerShell",
      "note": "Cmdlets; pipeline and objects; scripts; execution policy; remoting"
     },
     {
      "name": "Active Directory",
      "note": "Domains, forests, domain controllers; users, groups and OUs; Group Policy; DNS"
     },
     {
      "name": "Authentication",
      "note": "NTLM; Kerberos tickets; service accounts; where credentials are stored"
     },
     {
      "name": "Enumeration",
      "note": "Users, shares and permissions; mapping attack paths with BloodHound"
     },
     {
      "name": "Attacks to understand",
      "note": "Password spraying; Kerberoasting; AS-REP roasting; pass-the-hash; NTLM relay; delegation and certificate misconfigurations"
     },
     {
      "name": "Defences",
      "note": "Tiered admin accounts; LAPS; managed service accounts; SMB signing; disabling NTLM; useful event IDs (4624, 4625, 4769)"
     },
     {
      "name": "Lab: Build a domain controller and one client using free evaluation copies",
      "note": ""
     },
     {
      "name": "Lab: Attack GOAD-Light, or your own small domain if your computer has under 16 GB of RAM",
      "note": ""
     },
     {
      "name": "Lab: For each attack, find the event log that reveals it",
      "note": ""
     },
     {
      "name": "Checkpoint: You can draw a path from a normal user to domain admin and name a control that breaks each step.",
      "note": ""
     }
    ]
   },
   {
    "name": "Defence: detection and incident response (weeks 27-30)",
    "tasks": [
     {
      "name": "SOC basics",
      "note": "Analyst tiers; alerts and triage; true and false positives; escalation; MITRE ATT&CK"
     },
     {
      "name": "Logs",
      "note": "Linux, Windows, web server, firewall and cloud logs; Sysmon; time zones and correlation"
     },
     {
      "name": "SIEM",
      "note": "Installing Wazuh; collecting logs; searching; dashboards; writing alerts"
     },
     {
      "name": "Network investigation",
      "note": "Beaconing; data theft; suspicious DNS; extracting files from captures"
     },
     {
      "name": "Phishing analysis",
      "note": "Email headers; SPF, DKIM and DMARC; checking links and attachments safely"
     },
     {
      "name": "Incident response",
      "note": "Prepare, identify, contain, eradicate, recover, learn; preserving evidence; timelines"
     },
     {
      "name": "Forensics and malware",
      "note": "Disk and memory images; Volatility; hashes and strings; sandboxing; indicators of compromise"
     },
     {
      "name": "Threat hunting",
      "note": "Forming a hypothesis; Sigma and YARA rules; measuring detection quality"
     },
     {
      "name": "Lab: Send Linux and Windows logs to Wazuh and detect your own brute-force test",
      "note": ""
     },
     {
      "name": "Lab: Solve 8 CyberDefenders or Blue Team Labs challenges",
      "note": ""
     },
     {
      "name": "Lab: Write three Sigma rules for attacks from earlier milestones",
      "note": ""
     },
     {
      "name": "Checkpoint: Given a set of logs, you can produce a timeline, the root cause and containment steps.",
      "note": ""
     }
    ]
   },
   {
    "name": "Cloud, containers and DevSecOps (weeks 31-33)",
    "tasks": [
     {
      "name": "Cloud basics",
      "note": "Shared responsibility; regions; compute, storage and networking; AWS, Azure and Google Cloud"
     },
     {
      "name": "Identity in the cloud",
      "note": "Users, roles and policies; temporary credentials; least privilege; privilege escalation paths"
     },
     {
      "name": "Common misconfigurations",
      "note": "Public storage; leaked keys; open security groups; metadata service abuse; weak logging"
     },
     {
      "name": "Containers",
      "note": "Images and layers; running as non-root; capabilities; container escape; image scanning"
     },
     {
      "name": "Kubernetes",
      "note": "Pods and services; RBAC; secrets; network policies; admission control"
     },
     {
      "name": "Pipeline security",
      "note": "Protected branches; short-lived credentials; pinned actions; signed builds; SBOMs"
     },
     {
      "name": "Infrastructure as code",
      "note": "Terraform basics; scanning for mistakes; detecting drift"
     },
     {
      "name": "Lab: Finish all levels of flaws.cloud and flaws2.cloud",
      "note": ""
     },
     {
      "name": "Lab: Complete 5 Kubernetes Goat scenarios locally",
      "note": ""
     },
     {
      "name": "Lab: Rewrite one Dockerfile to be smaller, non-root and free of critical findings",
      "note": ""
     },
     {
      "name": "Checkpoint: You can review a small cloud set-up and list its top five risks with fixes.",
      "note": ""
     }
    ]
   },
   {
    "name": "Capstone, reporting and getting hired (weeks 34-36)",
    "tasks": [
     {
      "name": "Professional reports",
      "note": "Executive summary; scope; severity (CVSS); evidence; reproduction steps; fix; retest result"
     },
     {
      "name": "Bug bounty",
      "note": "Reading programme rules; choosing a scope; avoiding duplicates; writing clear submissions"
     },
     {
      "name": "CTF practice",
      "note": "Web, crypto, forensics, reversing and binary exploitation; team play; write-ups"
     },
     {
      "name": "Portfolio",
      "note": "GitHub structure; blog posts; redacting sensitive data; short demo videos"
     },
     {
      "name": "Job preparation",
      "note": "Choosing a first role; CV built on projects; common interview questions; explaining risk to non-technical people"
     },
     {
      "name": "Staying current",
      "note": "Following advisories and CISA's known exploited vulnerabilities list; reading write-ups; choosing a specialism"
     },
     {
      "name": "Lab: Complete the capstone (project 8)",
      "note": ""
     },
     {
      "name": "Lab: Take part in one CTF",
      "note": ""
     },
     {
      "name": "Lab: Submit one good report to a bug bounty or disclosure programme",
      "note": ""
     },
     {
      "name": "Checkpoint: Someone else can read your report, reproduce the finding and apply the fix.",
      "note": ""
     }
    ]
   },
   {
    "name": "Portfolio projects",
    "tasks": [
     {
      "name": "Home security lab",
      "note": "Publish: Repository with diagram, set-up guide and snapshot notes"
     },
     {
      "name": "Network scanner in Python",
      "note": "Publish: Tool with README, tests and a comparison table"
     },
     {
      "name": "Vulnerable app and its secure twin",
      "note": "Publish: Two branches plus a page per flaw: cause, exploit, fix"
     },
     {
      "name": "Security review of an app you built",
      "note": "Publish: Before-and-after report with severity ratings"
     },
     {
      "name": "Secure CI/CD pipeline",
      "note": "Publish: Reusable GitHub Actions workflow"
     },
     {
      "name": "Boot-to-root write-ups",
      "note": "Publish: Five write-ups in a consistent format"
     },
     {
      "name": "Attack and detect lab",
      "note": "Publish: Rules, screenshots and a coverage table"
     },
     {
      "name": "Capstone: full security assessment",
      "note": "Publish: A 15-25 page professional report and a 5-minute demo"
     }
    ]
   }
  ]
 },
 {
  "name": "Get fit",
  "target": 30,
  "weekly": 3,
  "milestones": [
   {
    "name": "Build the habit (weeks 1-2)",
    "tasks": [
     {
      "name": "Pick your three usual times",
      "note": "Put them in your calendar like appointments"
     },
     {
      "name": "Three 20-minute brisk walks in one week",
      "note": ""
     },
     {
      "name": "Learn the basic moves",
      "note": "Squat, hip hinge, push-up against a wall or bench, row, plank"
     },
     {
      "name": "Two full-body sessions in one week",
      "note": "Two sets of 8-10 of each move, stopping before your form slips"
     },
     {
      "name": "Checkpoint: six sessions done in two weeks",
      "note": ""
     }
    ]
   },
   {
    "name": "Build a base (weeks 3-6)",
    "tasks": [
     {
      "name": "Three full-body sessions in one week",
      "note": "Three sets of 8-12 of each move"
     },
     {
      "name": "Write down sets and reps",
      "note": "Add a little only when every set feels steady"
     },
     {
      "name": "Walk or jog for 25 minutes without stopping",
      "note": ""
     },
     {
      "name": "Add a five-minute warm-up and cool-down",
      "note": ""
     },
     {
      "name": "Checkpoint: hold a plank for 45 seconds",
      "note": ""
     }
    ]
   },
   {
    "name": "Get stronger (weeks 7-12)",
    "tasks": [
     {
      "name": "Move to a harder version of each exercise",
      "note": "Lower push-ups, split squats, heavier rows"
     },
     {
      "name": "One longer cardio session a week",
      "note": "30-40 minutes at a pace where you can still talk"
     },
     {
      "name": "Take one easy week",
      "note": "Half the sets, to recover"
     },
     {
      "name": "Repeat your week 2 session and compare",
      "note": ""
     },
     {
      "name": "Checkpoint: choose the next goal",
      "note": "A 5 km run, a first pull-up or a strength target"
     }
    ]
   }
  ]
 },
 {
  "name": "Read more",
  "target": 20,
  "milestones": [
   {
    "name": "Set up",
    "tasks": [
     {
      "name": "List five books you want to read",
      "note": "Mix easy and demanding ones"
     },
     {
      "name": "Choose a fixed reading time and place",
      "note": ""
     },
     {
      "name": "Keep the book where you will see it",
      "note": "Leave your phone in another room"
     }
    ]
   },
   {
    "name": "First book",
    "tasks": [
     {
      "name": "Read the first 50 pages",
      "note": "Not enjoying it? Swap it for another"
     },
     {
      "name": "Reach the halfway point",
      "note": ""
     },
     {
      "name": "Finish the book",
      "note": ""
     },
     {
      "name": "Write three sentences about it",
      "note": "What it said, what you liked, what you will use"
     }
    ]
   },
   {
    "name": "Make it stick",
    "tasks": [
     {
      "name": "Finish a second book",
      "note": ""
     },
     {
      "name": "Try a kind of book you do not usually read",
      "note": ""
     },
     {
      "name": "Tell someone about a book you finished",
      "note": ""
     },
     {
      "name": "Finish a third book",
      "note": ""
     },
     {
      "name": "Choose your next five books",
      "note": ""
     }
    ]
   }
  ]
 },
 {
  "name": "Learn a language",
  "target": 25,
  "milestones": [
   {
    "name": "First words (weeks 1-4)",
    "tasks": [
     {
      "name": "Learn the sounds and the alphabet",
      "note": "Copy a native speaker out loud"
     },
     {
      "name": "Learn the 100 most common words",
      "note": "Use spaced-repetition flashcards"
     },
     {
      "name": "Greet people and introduce yourself",
      "note": ""
     },
     {
      "name": "Learn numbers, days and telling the time",
      "note": ""
     },
     {
      "name": "Checkpoint: talk about yourself for one minute",
      "note": ""
     }
    ]
   },
   {
    "name": "Everyday basics (weeks 5-12)",
    "tasks": [
     {
      "name": "Know the 500 most common words",
      "note": ""
     },
     {
      "name": "Describe your day in the present tense",
      "note": ""
     },
     {
      "name": "Order food, shop and ask for directions",
      "note": ""
     },
     {
      "name": "Talk about yesterday and tomorrow",
      "note": "Basic past and future forms"
     },
     {
      "name": "Listen to a beginner podcast three times",
      "note": "First for the gist, then with the transcript, then without"
     },
     {
      "name": "Checkpoint: a five-minute chat with a tutor or partner",
      "note": ""
     }
    ]
   },
   {
    "name": "Real conversations (weeks 13-24)",
    "tasks": [
     {
      "name": "Know 1,000 words",
      "note": ""
     },
     {
      "name": "Read a short graded reader",
      "note": ""
     },
     {
      "name": "Watch an episode with subtitles in the language",
      "note": ""
     },
     {
      "name": "Keep a three-sentence diary for two weeks",
      "note": "Ask someone to correct it"
     },
     {
      "name": "Have a weekly conversation for a month",
      "note": ""
     },
     {
      "name": "Checkpoint: a 15-minute conversation without switching language",
      "note": ""
     }
    ]
   }
  ]
 }
];
