FROM php:8.3-apache

RUN apt-get update --assume-yes \
 && apt-get install --assume-yes zlib1g-dev libpng-dev gettext locales \
 && locale-gen en_US.UTF-8 \
 && docker-php-ext-install mysqli gettext gd mbstring \
 && apt-get clean \
 && rm -rf /var/lib/apt/lists/*
