<?php

namespace App\Services\Admin;

use App\Models\WalletTransaction;

class WalletHistory
{
    public function pageData(): array
    {
        return ['transactions' => WalletTransaction::with(['vendor', 'booking'])->latest('id')->paginate(15)];
    }
}
