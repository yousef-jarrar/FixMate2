<?php

namespace App\Http\Controllers\PublicSite;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class ContactController extends Controller
{
    public function store(Request $request): Response
    {
        $message = $request->validate([
            'subject' => ['required', 'string', 'max:255'],
            'message' => ['required', 'string', 'max:5000'],
        ]);

        ContactMessage::forceCreate($message + [
            'sender_id' => $request->user()->id,
            'status' => 'pending',
        ]);

        return response()->noContent(201);
    }
}
