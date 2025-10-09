.PHONY: all build watch start serve clean install help

# Colors for terminal output
GREEN := \033[0;32m
NC := \033[0m # No Color
BOLD := \033[1m

# Default target
all: install build

# Install dependencies
install:
	@echo "$(GREEN)Installing dependencies...$(NC)"
	npm install

# Build the project
build:
	@echo "$(GREEN)Building project...$(NC)"
	npm run build

# Watch for changes
watch:
	@echo "$(GREEN)Watching for changes...$(NC)"
	npm run watch

# Start development server
start:
	@echo "$(GREEN)Starting development server...$(NC)"
	npm start

# Start development server with live reload
serve:
	@echo "$(GREEN)Starting development server with live reload...$(NC)"
	npm run serve

# Clean build artifacts and dependencies
clean:
	@echo "$(GREEN)Cleaning project...$(NC)"
	rm -rf dist
	rm -rf node_modules

# Help command
help:
	@echo "$(BOLD)Available commands:$(NC)"
	@echo "  $(BOLD)make$(NC)          - Install dependencies and build project"
	@echo "  $(BOLD)make install$(NC)  - Install project dependencies"
	@echo "  $(BOLD)make build$(NC)    - Build the project (minify and obfuscate)"
	@echo "  $(BOLD)make watch$(NC)    - Watch for changes and rebuild"
	@echo "  $(BOLD)make start$(NC)    - Start development server with watch mode"
	@echo "  $(BOLD)make serve$(NC)    - Start development server with live reload"
	@echo "  $(BOLD)make clean$(NC)    - Remove build artifacts and dependencies"
	@echo "  $(BOLD)make help$(NC)     - Show this help message"