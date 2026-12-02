# Software development

Read this guide when the project is software development. It gives the meaning of
the role files' terms in software and adds rules specific to software work.

| Term | Meaning in software development |
| --- | --- |
| Deliverable | A change set: code, configuration, migrations, documentation or infrastructure |
| Version under evaluation | The exact commit, plus the build or deployment being evaluated. Each repair produces a new version. |
| Shared state | Repositories, branches, worktrees, environments and external services |
| Decisions inside a deliverable | Module structure, data model, API shape, dependency choices and error handling within the assigned scope |
| Interfaces between assignments | APIs, schemas, shared types, events and other contracts that more than one assignment depends on. Each has one assigned owner. |
| Producer's checks | Builds, type checks, tests, linters and local runs. They are production evidence only. |
| Investigator's material | Source code, version history, issues and pull requests, CI logs, runtime logs, dependency manifests, and documentation for the dependency versions in use |
| Researcher's sources | Alternative libraries and tools, prior art, standards, papers, design references and outside technical discussions |
| Stated requirements | Requirements, invariants, compatibility, security and privacy boundaries, and performance budgets |
| Intended use | Operating the running product through its real interface: the UI for an application, or the public API or CLI when that is the product. Include persistence, reloads, failures and recovery where relevant. |
| Diagnostic evidence | Automated test suites, mocks, synthetic interaction scripts and injected states |
| Evaluation inputs | Test data and fixtures, which stay fixed while a version is evaluated |
| Repair | A fix by the retained producer, followed by retests of affected behaviour at the new commit |
| Integration | Combining assignment branches, resolving conflicts and verifying the combined result |
| Interpretive work (`producer.interpretive`) | Interface and interaction design, visual design, motion and sound, and product voice and copy |
| Standing evaluation | Requirements traceability across the code, the content and the running product, with experience judged through real use |
| A change that reaches beyond its component | A change to a public API, a module's responsibility, a data flow, persistence, a security or privacy guarantee, or a shared configuration |
| Project documents | READMEs, architecture and module overviews, API references, runbooks, decision records and in-code documentation |

## Rules for software work

- The coordinator owns staging, commits, pushes and merges unless a brief grants an
  exact scope.
- Merging into the main branch, or into any branch others build on as accepted,
  integrates into relied-on shared state and waits for the required evaluation.
  Combining assignment branches on an integration branch for evaluation does not.
- Each producer working in parallel uses its own branch or worktree. When closing a
  producer, integrate or remove its worktree. Before replacing a lost producer,
  inspect its branch or worktree for uncommitted or partial changes.
- Evaluation through intended use must use the running product. Internal probes
  cannot substitute for its real interface, and diagnostic evidence receives no
  credit for that evaluation.
- Run checks and evaluations on the runtime versions the project declares and its
  CI uses, when they are available at reasonable cost.
- A test should catch a realistic defect or protect meaningful behaviour. Do not
  write tests that mirror constants or mocks.
- Staging, deployment and operating external services require explicit authority
  in the brief.
- Configuration and administrative changes need relevant inspection and
  behavioural scenarios. Do not invent a UI journey for them.
- Reading documentation for a dependency version the project uses is
  investigation. Comparing alternative libraries is research.
