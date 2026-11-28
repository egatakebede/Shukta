<?php

use App\Http\Controllers\ProviderController;
use App\Http\Controllers\ReportController;
use Illuminate\Support\Facades\Route;

Route::get('/providers', [ProviderController::class, 'index']);
Route::post('/reports', [ReportController::class, 'storeApi']);
Route::post('/reports/{report}/consent', [ReportController::class, 'consentApi']);
