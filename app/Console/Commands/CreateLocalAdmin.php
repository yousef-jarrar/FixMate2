<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

class CreateLocalAdmin extends Command
{
    protected $signature = 'fixmate:make-admin {email}';

    protected $description = 'Create an administrator for the local FixMate project';

    public function handle(): int
    {
        if (! app()->environment('local', 'testing')) {
            $this->error('Use this command in a local or test environment.');

            return self::FAILURE;
        }

        $email = mb_strtolower(trim($this->argument('email')));
        $validator = Validator::make(['email' => $email], ['email' => ['required', 'email', 'max:255', 'unique:users']]);
        if ($validator->fails()) {
            $this->error($validator->errors()->first());

            return self::FAILURE;
        }

        $password = $this->secret('Password');
        $validator = Validator::make(['password' => $password], [
            'password' => ['required', 'string', 'max:72', Password::min(12)->mixedCase()->numbers()->symbols()],
        ]);
        if ($validator->fails()) {
            $this->error($validator->errors()->first());

            return self::FAILURE;
        }

        $user = new User([
            'first_name' => 'FixMate',
            'last_name' => 'Admin',
            'email' => $email,
            'password' => $password,
            'phone' => '0790000000',
            'location' => 'عمّان',
            'gender' => 'male',
        ]);
        $user->role = 'admin';
        $user->save();

        $this->info('Local administrator created.');

        return self::SUCCESS;
    }
}
