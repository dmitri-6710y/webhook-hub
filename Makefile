install: install-api install-web

install-api: cd api && npm install

install-web: cd web && npm install

up:
	npx concurrently --kill-others --names "API,WEB,MOCK" \
		"cd api && npm run dev" \
		"cd web && npm run dev" \
		"node scripts/mock-subscriber.js"
