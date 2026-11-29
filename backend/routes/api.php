<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\EvidenceController;
use App\Http\Controllers\ProviderController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\ReporterOtpController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/register', [ReporterOtpController::class, 'register'])->middleware('throttle:5,1');
Route::post('/auth/register/verify', [ReporterOtpController::class, 'verifyRegistration'])->middleware('throttle:10,1');
Route::post('/auth/forgot-password', [ReporterOtpController::class, 'forgotPassword'])->middleware('throttle:5,1');
Route::post('/auth/reset-password', [ReporterOtpController::class, 'resetPassword'])->middleware('throttle:10,1');
Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/auth/accept-invitation', [AuthController::class, 'acceptInvitation'])->middleware('throttle:10,1');
Route::get('/translations', [AdminController::class, 'translations']);

Route::post('/telegram/webhook', [\App\Http\Controllers\BotController::class, 'telegram']);
Route::post('/ussd', [\App\Http\Controllers\BotController::class, 'ussd']);

Route::get('/providers', [ProviderController::class, 'index']);
Route::post('/reports', [ReportController::class, 'storeApi'])->middleware('throttle:20,1');
Route::post('/reports/{report}/consent', [ReportController::class, 'consentApi'])->middleware('throttle:30,1');
Route::post('/reports/{report}/evidence', [EvidenceController::class, 'store'])->middleware('throttle:20,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/my-reports', [AuthController::class, 'myReports']);
    Route::get('/my-reports/{report}', [AuthController::class, 'reportDetail']);
    Route::patch('/my-reports/{report}/contact', [AuthController::class, 'updateReportContact']);
    Route::post('/my-reports/{report}/consent/withdraw', [AuthController::class, 'withdrawConsent']);
    Route::post('/my-reports/{report}/evidence', [EvidenceController::class, 'storeForReporter']);

    Route::get('/provider/cases', [ProviderController::class, 'inbox']);
    Route::get('/provider/cases/{report}', [ProviderController::class, 'caseDetail']);
    Route::patch('/provider/cases/{report}/status', [ProviderController::class, 'updateStatus']);
    Route::post('/provider/cases/{report}/reveal-contact', [ProviderController::class, 'revealContact'])->middleware('throttle:10,1');
    Route::get('/provider/cases/{report}/evidence/{evidence}', [EvidenceController::class, 'download'])->middleware('throttle:30,1');

    Route::get('/admin/overview', [AdminController::class, 'overview']);
    Route::post('/admin/invitations', [AdminController::class, 'invite'])->middleware('throttle:10,1');
    Route::get('/admin/staff', [AdminController::class, 'staff']);
    Route::post('/admin/users/{user}/revoke', [AdminController::class, 'revokeUser']);
    Route::patch('/admin/organizations/{organization}/status', [AdminController::class, 'updateOrganizationStatus']);
    Route::get('/admin/referrals', [AdminController::class, 'referrals']);
    Route::get('/admin/audit-logs', [AdminController::class, 'auditLogs']);
    Route::get('/admin/settings', [AdminController::class, 'settings']);
    Route::put('/admin/settings', [AdminController::class, 'updateSettings']);
    Route::post('/admin/force-logout', [AdminController::class, 'forceLogout']);
});
