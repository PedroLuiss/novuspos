<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return app()->environment('local')
        ? redirect('/docs/api')
        : view('welcome');
});
