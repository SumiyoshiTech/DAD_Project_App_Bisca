<?php
namespace App\Http\Controllers;

use App\Http\Requests\StoreGameRequest;
use App\Models\CoinTransaction;
use App\Models\CoinTransactionType;
use App\Models\Game;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GameController extends Controller
{
    /**
     * Lista todos os jogos.
     * Mais tarde podes filtrar por jogador autenticado, etc.
     */
    public function index(Request $request)
    {
        $query = Game::query()->with(['winner']);

        if ($request->has('type') && in_array($request->type, ['3', '9'])) {
            $query->where('type', $request->type);
        }

        if ($request->filled('user_id')) {
            $userId = $request->user_id;

            $query->where(function ($q) use ($userId) {
                $q->where('player1_user_id', $userId)
                    ->orWhere('player2_user_id', $userId);
            });
        }

        if ($request->has('match_id')) {
            $query->where('match_id', $request->match_id);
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
        $sortField     = $request->input('sort_by', 'began_at');
        $sortDirection = $request->input('sort_direction', 'desc');

        $allowedSortFields = [
            'began_at',
            'ended_at',
            'total_time',
            'type',
            'status',
        ];

        if (in_array($sortField, $allowedSortFields)) {
            $query->orderBy($sortField, $sortDirection === 'asc' ? 'asc' : 'desc');
        }

        // Pagination
        $perPage = $request->input('per_page', 15);
        $games   = $query->paginate($perPage);

        return response()->json([
            'data' => $games->items(),
            'meta' => [
                'current_page' => $games->currentPage(),
                'last_page'    => $games->lastPage(),
                'per_page'     => $games->perPage(),
                'total'        => $games->total(),
            ],
        ]);
    }

    /**
     * Cria um novo jogo.
     */
    public function store(StoreGameRequest $request)
    {
        $game = null;

        DB::transaction(function () use ($request, &$game) {

            $game = Game::create($request->validated());

            $player1 = User::find($game->player1_user_id);
            $player2 = User::find($game->player2_user_id);

            if (! $player1 || ! $player2) {
                abort(400, 'Jogadores inválidos para este jogo.');
            }

            // verificar saldo mínimo de 2 coins para cada um
            if ($player1->coins_balance < 2 || $player2->coins_balance < 2) {
                abort(400, 'Ambos os jogadores precisam de pelo menos 2 coins para jogar.');
            }

            // tipo de transação "Game fee"
            $feeType = CoinTransactionType::where('name', 'Game fee')->firstOrFail();

            foreach ([$player1, $player2] as $player) {
                CoinTransaction::create([
                    'transaction_datetime'     => now(),
                    'user_id'                  => $player->id,
                    'match_id'                 => $game->match_id ?? null,
                    'game_id'                  => $game->id,
                    'coin_transaction_type_id' => $feeType->id,
                    'coins'                    => -2, // debita 2 coins
                ]);

                $player->increment('coins_balance', -2);
            }
        });

        return response()->json($game, 201);
    }

    // Mostra um jogo específico.

    public function show(Game $game)
    {
        $game->load(['winner', 'loser', 'player1', 'player2']);
        return $game;
    }

    public function update(StoreGameRequest $request, Game $game)
    {
        DB::transaction(function () use ($request, $game) {
            $game->update($request->validated());

            // tratar das coins quando o jogo termina
            $this->handleGameCoins($game);
        });

        return response()->json($game);
    }

    public function destroy(Game $game)
    {
        $game->delete();

        return response()->noContent();
    }

    // Lida com os prémios em coins quando o jogo termina.

    private function handleGameCoins(Game $game): void
    {
        // só mexer em coins se o jogo terminou
        if ($game->status !== 'Ended') {
            return;
        }

        if ($game->player1_points === null || $game->player2_points === null) {
            return;
        }

        $player1 = User::find($game->player1_user_id);
        $player2 = User::find($game->player2_user_id);

        if (! $player1 || ! $player2) {
            return;
        }

        // tipo de transação "Game payout"
        $payoutType = CoinTransactionType::where('name', 'Game payout')->firstOrFail();

        // evitar pagar duas vezes: se já existir Game payout para este jogo, não faz nada
        $jaPagou = CoinTransaction::where('game_id', $game->id)
            ->where('coin_transaction_type_id', $payoutType->id)
            ->exists();

        if ($jaPagou) {
            return;
        }

        $p1Points = $game->player1_points;
        $p2Points = $game->player2_points;

        //  EMPATE → cada jogador recebe +1 coin
        if ($p1Points === $p2Points) {
            foreach ([$player1, $player2] as $player) {
                CoinTransaction::create([
                    'transaction_datetime'     => now(),
                    'user_id'                  => $player->id,
                    'match_id'                 => $game->match_id ?? null,
                    'game_id'                  => $game->id,
                    'coin_transaction_type_id' => $payoutType->id,
                    'coins'                    => 1,
                ]);

                $player->increment('coins_balance', 1);
            }
            return;
        }

        //  Vitória → descobrir vencedor e pontos
        $winner     = $p1Points > $p2Points ? $player1 : $player2;
        $winnerPts  = max($p1Points, $p2Points);
        $prizeCoins = 0;

        if ($winnerPts >= 120) {
            $prizeCoins = 6; // bandeira
        } elseif ($winnerPts >= 91) {
            $prizeCoins = 4; // capote
        } elseif ($winnerPts >= 61) {
            $prizeCoins = 3; // vitória normal
        } else {
            // menos de 61 pontos → pelas regras não há prémio
            return;
        }

        CoinTransaction::create([
            'transaction_datetime'     => now(),
            'user_id'                  => $winner->id,
            'match_id'                 => $game->match_id ?? null,
            'game_id'                  => $game->id,
            'coin_transaction_type_id' => $payoutType->id,
            'coins'                    => $prizeCoins,
        ]);

        $winner->increment('coins_balance', $prizeCoins);
    }
}
