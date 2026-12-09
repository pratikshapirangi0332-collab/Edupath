FROM php:8.3-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends libcurl4-openssl-dev \
    && docker-php-ext-install curl pdo_mysql pdo_sqlite \
    && rm -rf /var/lib/apt/lists/* \
    && a2enmod rewrite

COPY apache-vhost.conf /etc/apache2/sites-available/000-default.conf
COPY . /var/www/html/

RUN mkdir -p /var/www/html/uploads/avatars /var/www/html/uploads/vtu \
    && chown -R www-data:www-data /var/www/html/uploads

EXPOSE 10000

CMD ["sh", "/var/www/html/docker-entrypoint.sh"]
