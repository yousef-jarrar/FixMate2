<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Models\User;
use App\Services\SubmitTechnicianApplication;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

class RegistrationController extends Controller
{
    public function store(RegisterRequest $request, SubmitTechnicianApplication $submission): JsonResponse
    {
        $details = $request->validated();
        $application = null;
        try {
            DB::transaction(function () use ($details, $submission, &$application) {
                $user = User::create(Arr::except($details, ['account_type', 'application']));
                if (($details['account_type'] ?? null) === 'technician') {
                    $application = $submission->submit($user, $details['application']);
                }
            });
        } catch (Throwable $failure) {
            if ($application?->work_permit_path) {
                Storage::disk('local')->delete($application->work_permit_path);
            }
            if ($failure instanceof UniqueConstraintViolationException) {
                throw ValidationException::withMessages(['email' => __('validation.unique', ['attribute' => 'email'])]);
            }
            throw $failure;
        }

        return response()->json(['message' => 'Account created.'], 201);
    }
}
