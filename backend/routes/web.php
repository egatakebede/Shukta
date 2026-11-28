<?php

use App\Http\Controllers\ReportController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/reports/create', [ReportController::class, 'create'])
    ->name('reports.create');
Route::post('/reports', [ReportController::class, 'store'])
    ->name('reports.store');
Route::get('/reports/confirmation', [ReportController::class, 'confirmation'])
    ->name('reports.confirmation');
