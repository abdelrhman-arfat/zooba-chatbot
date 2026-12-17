# Search Existing Memory or Context

- Read `docs/memory/README.md` to find the relevant feature documentation.
- Read the relevant `docs/memory/{feature-name}/README.md` and `.md` files before exploring or modifying frontend code.
- Read only the documentation relevant to the current task.

# Update or Add Context

- After modifying a feature, update its relevant `docs/memory/{feature-name}/*.md` files with the changes.
- When adding a new feature, create its documentation under `docs/memory/{feature-name}/`.
- Update `docs/memory/README.md` to reflect the changes and keep the main map accurate.
- Update the root `AGENTS.md` when changes affect project-wide instructions, conventions, architecture, or workflows.

# Rules

- Always check existing memory before searching the codebase.
- Keep documentation concise, accurate, and consistent with the implementation.
- Document relevant frontend context, including components, routes, state management, API integration, and important dependencies when applicable.
- Do not duplicate existing documentation or document implementation details that are not useful for future tasks.
- When updating feature context, keep the feature documentation and main README synchronized.
- Keep the root `AGENTS.md` updated with important project-wide knowledge and instructions.
- Do not copy feature-specific details into the root `AGENTS.md` unless they apply across the project.