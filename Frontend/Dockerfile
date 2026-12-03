# Stage 1: use Node to turn the React code into plain HTML, CSS and JS.
FROM public.ecr.aws/docker/library/node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: serve those files with nginx. Node is not needed any more.
FROM public.ecr.aws/nginx/nginx-unprivileged:stable-alpine
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

# Where the backend is. Kubernetes can override this.
ENV BACKEND_URL=http://backend:8000

EXPOSE 8080
