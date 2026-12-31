FROM nginx:alpine

COPY nginx.conf /etc/nginx/nginx.conf
COPY docker/40-livre-demo.sh /docker-entrypoint.d/40-livre-demo.sh
RUN chmod +x /docker-entrypoint.d/40-livre-demo.sh
COPY index.html /usr/share/nginx/html/index.html
COPY logo_livre.png /usr/share/nginx/html/logo_livre.png
COPY tracking-polling.js /usr/share/nginx/html/tracking-polling.js
COPY privacy.html /usr/share/nginx/html/privacy.html
COPY terms.html /usr/share/nginx/html/terms.html
COPY support.html /usr/share/nginx/html/support.html
COPY payment.html /usr/share/nginx/html/payment.html
COPY pagar.html /usr/share/nginx/html/pagar.html
COPY pago-demo.html /usr/share/nginx/html/pago-demo.html
COPY css/ /usr/share/nginx/html/css/
COPY assets/ /usr/share/nginx/html/assets/

ARG MERCADOPAGO_PUBLIC_KEY=
RUN sed -i "s|__MERCADOPAGO_PUBLIC_KEY__|${MERCADOPAGO_PUBLIC_KEY}|" /usr/share/nginx/html/index.html /usr/share/nginx/html/pagar.html

EXPOSE 80
