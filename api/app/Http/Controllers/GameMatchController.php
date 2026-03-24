<?php

namespace App\Http\Controllers;

use App\Models\GameMatch;
use App\Http\Requests\StoreGameMatchRequest;
use App\Models\User;
use Illuminate\Http\Request;
use App\Models\CoinTransaction;
use App\Models\CoinTransactionType;
use Illuminate\Support\Facades\DB;

class GameMatchController extends Controller
{
    /**
     * Lista todos os matches.
     */
    public function index(Request $request)
    {
        $query = GameMatch::query()->with(['winner']);

        if ($request->has('type') && in_array($request->type, ['3', '9'])) {
            $query->where('type', $request->type);
        }

        if ($request->has('status') && in_array($request->status, ['Pending', 'Playing', 'Ended', 'Interrupted'])) {
            $query->where('status', $request->status);
        }

		if ($request->filled('winner')) {
    	$query->whereHas('winner', function ($q) use ($request) {
        	$q->where('name', 'like', '%' . $request->winner . '%');
    		});
		}

        // Sorting
        $sortField = $request->input('sort_by', 'began_at');
        $sortDirection = $request->input('sort_direction', 'desc');

        $allowedSortFields = [
            'began_at',
            'ended_at',
            'total_time',
            'type',
            'status'
        ];

        if (in_array($sortField, $allowedSortFields)) {
            $query->orderBy($sortField, $sortDirection === 'asc' ? 'asc' : 'desc');
        }

        // Pagination
        $perPage = $request->input('per_page', 15);
        $matches = $query->paginate($perPage);

        return response()->json([
            'data' => $matches->items(),
            'meta' => [
                'current_page' => $matches->currentPage(),
                'last_page' => $matches->lastPage(),
                'per_page' => $matches->perPage(),
                'total' => $matches->total()
            ]
        ]);
    }

    /**
     * Cria um novo match.
     */
    public function store(StoreGameMatchRequest $request)
    {
        $gameMatch = null;

        DB::transaction(function () use ($request, &$gameMatch) {
            // criar match como já tinhas
            $gameMatch = GameMatch::create($request->validated());

            $stake = $gameMatch->stake;

            // ir buscar jogadores
            $player1 = User::find($gameMatch->player1_user_id);
            $player2 = User::find($gameMatch->player2_user_id);

            if (!$player1 || !$player2) {
                abort(400, 'Jogadores inválidos para este match.');
            }

            // verificar saldo suficiente
            if ($player1->coins_balance < $stake || $player2->coins_balance < $stake) {
                abort(400, 'Ambos os jogadores precisam de ter pelo menos o valor da stake em coins.');
            }

            // tipo "Match stake"
            $stakeType = CoinTransactionType::where('name', 'Match stake')->firstOrFail();

            foreach ([$player1, $player2] as $player) {
                CoinTransaction::create([
                    'transaction_datetime'     => now(),
                    'user_id'                  => $player->id,
                    'match_id'                 => $gameMatch->id,
                    'game_id'                  => null,
                    'coin_transaction_type_id' => $stakeType->id,
                    'coins'                    => -$stake,
                ]);

                $player->increment('coins_balance', -$stake);
            }
        });

        return response()->json($gameMatch, 201);
    }

    /**
     * Mostra um match específico.
     */
    public function show(GameMatch $match)
    {
		$match->load(['winner','loser','player1','player2']);
        return $match;
    }

    /**
     * Atualiza um match existente.
     */
    public function update(StoreGameMatchRequest $request, GameMatch $gameMatch)
    {
        DB::transaction(function () use ($request, $gameMatch) {
            $gameMatch->update($request->validated());

            $this->handleMatchCoins($gameMatch);
        });

        return response()->json($gameMatch);
    }

    /**
     * Apaga um match.
     */
    public function destroy(GameMatch $gameMatch)
    {
        $gameMatch->delete();

        return response()->noContent();
    }

    /**
     * Lida com o payout da match quando termina.
     */
    private function handleMatchCoins(GameMatch $gameMatch): void
    {
        if ($gameMatch->status !== 'Ended' || !$gameMatch->winner_user_id) {
            return;
        }

        $winner = User::find($gameMatch->winner_user_id);
        if (!$winner) {
            return;
        }

        $stake = $gameMatch->stake;
        $total = $stake * 2;
        $payoutCoins = $total - 1; // 1 coin fica para a plataforma

        $payoutType = CoinTransactionType::where('name', 'Match payout')->firstOrFail();

        // evitar pagar duas vezes
        $jaPagou = CoinTransaction::where('match_id', $gameMatch->id)
            ->where('coin_transaction_type_id', $payoutType->id)
            ->exists();

        if ($jaPagou) {
            return;
        }

        CoinTransaction::create([
            'transaction_datetime'     => now(),
            'user_id'                  => $winner->id,
            'match_id'                 => $gameMatch->id,
            'game_id'                  => null,
            'coin_transaction_type_id' => $payoutType->id,
            'coins'                    => $payoutCoins,
        ]);

        $winner->increment('coins_balance', $payoutCoins);
    }
}
