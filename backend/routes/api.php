<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ProviderController;
use App\Http\Controllers\ReportController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/auth/accept-invitation', [AuthController::class, 'acceptInvitation']);

Route::get('/providers', [ProviderController::class, 'index']);
Route::post('/reports', [ReportController::class, 'storeApi']);
Route::post('/reports/{report}/consent', [ReportController::class, 'consentApi']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    Route::get('/provider/cases', [ProviderController::class, 'inbox']);
    Route::get('/provider/cases/{report}', [ProviderController::class, 'caseDetail']);
    Route::patch('/provider/cases/{report}/status', [ProviderController::class, 'updateStatus']);
    Route::post('/provider/cases/{report}/reveal-contact', [ProviderController::class, 'revealContact']);

    Route::get('/admin/overview', [AdminController::class, 'overview']);
    Route::post('/admin/invitations', [AdminController::class, 'invite']);
});
