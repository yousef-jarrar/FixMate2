<?php

namespace App\Console;

use Illuminate\Foundation\Console\ServeCommand as LaravelServeCommand;

class ServeCommand extends LaravelServeCommand
{
    protected function serverCommand(): array
    {
        $command = parent::serverCommand();

        // Multipart upload notices can be emitted before Laravel builds its JSON response.
        array_splice($command, 1, 0, ['-d', 'display_errors=0', '-d', 'log_errors=1']);

        return $command;
    }
}
