.PHONY: all build watch start serve clean install help docker-up docker-down docker-build docker-prod docker-clean docker-logs test test-watch lint lint-js lint-css lint-html .check-docker .check-compose

# Colors for terminal output
GREEN := \033[0;32m
YELLOW := \033[0;33m
NC := \033[0m # No Color
BOLD := \033[1m

# Tool detection
DOCKER := $(shell command -v docker 2>/dev/null)
DOCKER_COMPOSE := $(shell command -v docker-compose 2>/dev/null)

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

# Testing commands
test:
	@echo "$(GREEN)Running tests with coverage...$(NC)"
	npm test

test-watch:
	@echo "$(GREEN)Running tests in watch mode...$(NC)"
	npm run test:watch

# Linting commands
lint:
	@echo "$(GREEN)Running all linters...$(NC)"
	npm run lint

lint-js:
	@echo "$(GREEN)Linting JavaScript files...$(NC)"
	npm run lint:js

lint-css:
	@echo "$(GREEN)Linting CSS files...$(NC)"
	npm run lint:css

lint-html:
	@echo "$(GREEN)Linting HTML files...$(NC)"
	npm run lint:html

# Docker commands
docker-up:
	@echo "$(GREEN)Starting Docker containers...$(NC)"
	$(MAKE) .check-compose >/dev/null
	@if [ -n "$(DOCKER_COMPOSE)" ]; then $(DOCKER_COMPOSE) up -d; else $(DOCKER) compose up -d; fi

docker-down:
	@echo "$(YELLOW)Stopping Docker containers...$(NC)"
	$(MAKE) .check-compose >/dev/null
	@if [ -n "$(DOCKER_COMPOSE)" ]; then $(DOCKER_COMPOSE) down; else $(DOCKER) compose down; fi

docker-build:
	@echo "$(GREEN)Building production Docker image...$(NC)"
	$(MAKE) .check-docker >/dev/null
	$(DOCKER) build -f docker/Dockerfile -t snake-game:latest .

docker-prod:
	@echo "$(GREEN)Building and running production container...$(NC)"
	$(MAKE) .check-docker >/dev/null
	$(DOCKER) build -f docker/Dockerfile -t snake-game:latest .
	-$(DOCKER) rm -f snake-game-prod >/dev/null 2>&1 || true
	$(DOCKER) run -d -p 8080:8080 --name snake-game-prod snake-game:latest

docker-clean:
	@echo "$(YELLOW)Cleaning Docker resources...$(NC)"
	$(MAKE) .check-docker .check-compose >/dev/null
	@if [ -n "$(DOCKER_COMPOSE)" ]; then $(DOCKER_COMPOSE) down -v; else $(DOCKER) compose down -v; fi
	$(DOCKER) system prune -f
	$(DOCKER) image prune -f

docker-logs:
	@echo "$(GREEN)Showing Docker logs...$(NC)"
	$(MAKE) .check-compose >/dev/null
	@if [ -n "$(DOCKER_COMPOSE)" ]; then $(DOCKER_COMPOSE) logs -f; else $(DOCKER) compose logs -f; fi

# Help command
help:
	@echo "$(BOLD)Available commands:$(NC)"
	@echo ""
	@echo "$(BOLD)Development:$(NC)"
	@echo "  $(BOLD)make$(NC)          - Install dependencies and build project"
	@echo "  $(BOLD)make install$(NC)  - Install project dependencies"
	@echo "  $(BOLD)make build$(NC)    - Build the project (minify and obfuscate)"
	@echo "  $(BOLD)make watch$(NC)    - Watch for changes and rebuild"
	@echo "  $(BOLD)make start$(NC)    - Start development server with watch mode"
	@echo "  $(BOLD)make serve$(NC)    - Start development server with live reload"
	@echo "  $(BOLD)make clean$(NC)    - Remove build artifacts and dependencies"
	@echo ""
	@echo "$(BOLD)Quality Assurance:$(NC)"
	@echo "  $(BOLD)make test$(NC)         - Run tests with coverage report"
	@echo "  $(BOLD)make test-watch$(NC)   - Run tests in watch mode"
	@echo "  $(BOLD)make lint$(NC)         - Run all linters (JS, CSS, HTML)"
	@echo "  $(BOLD)make lint-js$(NC)      - Lint JavaScript files only"
	@echo "  $(BOLD)make lint-css$(NC)     - Lint CSS files only"
	@echo "  $(BOLD)make lint-html$(NC)    - Lint HTML files only"
	@echo ""
	@echo "$(BOLD)Docker:$(NC)"
	@echo "  $(BOLD)make docker-up$(NC)     - Start Docker containers in background"
	@echo "  $(BOLD)make docker-down$(NC)   - Stop Docker containers"
	@echo "  $(BOLD)make docker-build$(NC)  - Build production Docker image"
	@echo "  $(BOLD)make docker-prod$(NC)   - Build and run production container (port 8080)"
	@echo "  $(BOLD)make docker-clean$(NC)  - Clean Docker resources (containers, volumes, images)"
	@echo "  $(BOLD)make docker-logs$(NC)   - Show Docker container logs"
	@echo ""
	@echo "  $(BOLD)make help$(NC)     - Show this help message"

.check-docker:
	@if [ -z "$(DOCKER)" ]; then echo "Docker CLI not found. Install Docker and ensure 'docker' is on PATH."; exit 127; fi
	@if [ ! -x "$(DOCKER)" ]; then echo "Docker CLI at '$(DOCKER)' is not executable. Check file permissions or mount options."; exit 126; fi

.check-compose:
	@if [ -z "$(DOCKER_COMPOSE)" ]; then \
		if [ -n "$(DOCKER)" ] && $(DOCKER) compose version >/dev/null 2>&1; then \
			echo "Using 'docker compose' plugin" >/dev/null; \
		else \
			echo "docker-compose not found and 'docker compose' plugin unavailable. Install Docker Compose."; exit 127; \
		fi; \
	fi