FROM nginx:alpine
LABEL org.opencontainers.image.source="https://github.com/TheCrazyFun/crm-laconio"
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY . /usr/share/nginx/html/
RUN mkdir -p /auth-templates \
    && mv /usr/share/nginx/html/auth/*.html /auth-templates/ \
    && rm -rf /usr/share/nginx/html/auth /usr/share/nginx/html/nginx.conf
EXPOSE 80
