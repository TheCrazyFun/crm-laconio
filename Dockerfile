FROM nginx:alpine
LABEL org.opencontainers.image.source="https://github.com/TheCrazyFun/crm-laconio"
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY . /usr/share/nginx/html/
RUN rm -f /usr/share/nginx/html/nginx.conf
EXPOSE 80
