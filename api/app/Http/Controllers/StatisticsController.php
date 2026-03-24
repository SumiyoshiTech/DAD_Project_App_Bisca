<?php

namespace App\Http\Controllers;

use App\Models\Game;

use App\Models\User;
use App\Models\GameMatch;
use App\Models\CoinPurchase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;

class StatisticsController extends Controller
{
    public function apiStats()
    {
        $userWithMostWins = GameMatch::selectRaw(
            'COUNT(*) as total_wins'
        )
        ->groupBy('winner_user_id')
        ->orderByDesc('total_wins')
        ->first();

		$userWithMostWinsGame = Game::selectRaw(
            'COUNT(*) as total_wins'
        )
        ->groupBy('winner_user_id')
        ->orderByDesc('total_wins')
        ->first();

		$totalGames = Game::count('id');
		$totalMatches = GameMatch::count('id');
		$totalUsers = User::count('id');

        return response()->json([
			'totalGames' => $totalGames,
			'totalMatches' => $totalMatches,
			'totalUsers' => $totalUsers,
			'totalWinsGames' => $userWithMostWinsGame->total_wins,
            'totalWins' => $userWithMostWins->total_wins
        ]);
    }
	public function purchasesStats()
	{
		$monthlyPurchases = CoinPurchase::selectRaw("strftime('%m',purchase_datetime) as month, SUM(euros) as total")
            ->groupBy('month')->orderBy('month')->get();

		$labelsPurchases = $this->getLabels($monthlyPurchases);

		return response()->json([
			'monthlyPurchases' => $monthlyPurchases,
			'labelsPurchases' => $labelsPurchases
		]);
	}
	private function getLabels($values)
    {
        return $values->pluck('month')->map(function ($month) {
            return \DateTime::createFromFormat('!m', $month)->format('F');
        });
    }
	public function gamesMatchesStats()
	{
		$monthlyGames = Game::selectRaw("strftime('%m',ended_at) as month, COUNT(*) as total")
            ->groupBy('month')->orderBy('month')->get();

		$monthlyMatches = GameMatch::selectRaw("strftime('%m',ended_at) as month, COUNT(*) as total")
            ->groupBy('month')->orderBy('month')->get();

		$labelsGames = $this->getLabels($monthlyGames);
		$labelsMatches = $this->getLabels($monthlyMatches);

		return response()->json([
			'monthlyGames'=>$monthlyGames,
			'monthlyMatches'=>$monthlyMatches,
			'labelsGames'=>$labelsGames,
			'labelsMatches'=>$labelsMatches
		]);


	}

	public function purchasesList(Request $request){
		$query = CoinPurchase::query()->with(['user']);



		if ($request->filled('user')) {
    	$query->whereHas('user', function ($q) use ($request) {
        	$q->where('name', 'like', '%' . $request->user . '%');
    		});
		}

        // Sorting
        $sortField = $request->input('sort_by', 'purchase_datetime');
        $sortDirection = $request->input('sort_direction', 'desc');

        $allowedSortFields = [
            'purchase_datetime',
        ];

        if (in_array($sortField, $allowedSortFields)) {
            $query->orderBy($sortField, $sortDirection === 'asc' ? 'asc' : 'desc');
        }

        // Pagination
        $perPage = $request->input('per_page', 15);
        $purchases = $query->paginate($perPage);

        return response()->json([
            'data' => $purchases->items(),
            'meta' => [
                'current_page' => $purchases->currentPage(),
                'last_page' => $purchases->lastPage(),
                'per_page' => $purchases->perPage(),
                'total' => $purchases->total()
            ]
        ]);

	}
	public function leaderBoard(Request $request){
		$usersWithMostWins = GameMatch::query()
    ->join('users', 'users.id', '=', 'matches.winner_user_id')
    ->selectRaw('
        matches.winner_user_id,
        users.name as user_name,
        COUNT(*) as total_wins,
        MAX(matches.ended_at) as last_game
    ')
    ->groupBy('matches.winner_user_id', 'users.name')
    ->orderByDesc('total_wins')
    ->orderBy('last_game', 'asc')
    ->paginate(15);

		$userWithMostWinsInGames = Game::query()
		->join('users', 'users.id', '=', 'games.winner_user_id')
    ->selectRaw('
        games.winner_user_id,
        users.name as user_name,
        COUNT(*) as total_wins,
		SUM(
            CASE
                WHEN
                    (
                        games.winner_user_id = games.player1_user_id
                        AND games.player1_points > 90
                    )
                    OR
                    (
                        games.winner_user_id = games.player2_user_id
                        AND games.player2_points > 90
                    )
                THEN 1
                ELSE 0
            END
        ) as wins_capote,

        SUM(
            CASE
                WHEN
                    (
                        games.winner_user_id = games.player1_user_id
                        AND games.player1_points = 120
                    )
                    OR
                    (
                        games.winner_user_id = games.player2_user_id
                        AND games.player2_points = 120
                    )
                THEN 1
                ELSE 0
            END
        ) as wins_bandeira,
        MAX(games.ended_at) as last_game
    ')
    ->groupBy('games.winner_user_id', 'users.name')
    ->orderByDesc('total_wins')
    ->orderBy('last_game', 'asc')
    ->paginate(15);

		return response()->json([
			'usersByWin' => $usersWithMostWins,
			'usersByGamesWon' => $userWithMostWinsInGames,
			'meta' => [
                'current_page' => $usersWithMostWins->currentPage(),
                'last_page' => $usersWithMostWins->lastPage(),
            ]
		]);
	}
	public function myStats(Request $request){
		$user = $request->user();
		$games = Game::with(['winner:id,name'])
    	->where(function ($query) use ($user) {
        	$query->where('player1_user_id', $user->id)
              ->orWhere('player2_user_id', $user->id);
    	})
    	->get();


		$gamesByMonth = Game::where(function ($query) use ($user) {
        $query->where('player1_user_id', $user->id)
              ->orWhere('player2_user_id', $user->id);
    	})
    	->selectRaw("strftime('%m', ended_at) as month, COUNT(*) as total")
    	->groupBy('month')
    	->orderBy('month')
    	->get();

		$matches = GameMatch::with(['winner:id,name'])
    	->where(function ($query) use ($user) {
        	$query->where('player1_user_id', $user->id)
              ->orWhere('player2_user_id', $user->id);
    	})
    	->get();

		$matchesByMonth = GameMatch::where(function ($query) use ($user) {
        $query->where('player1_user_id', $user->id)
              ->orWhere('player2_user_id', $user->id);
    	})
    	->selectRaw("strftime('%m', ended_at) as month, COUNT(*) as total")
    	->groupBy('month')
    	->orderBy('month')
    	->get();

		return response()->json([
			'myGames' => $games,
			'gameByMonth' => $gamesByMonth,
			'myMatches' => $matches,
			'matchesByMonth' => $matchesByMonth
		]);
	}
	public function totalQuantity(){
		$user = Auth::user();
		$totalOfGames = Game::where(function ($query) use ($user) {
        	$query->where('player1_user_id', $user->id)
              ->orWhere('player2_user_id', $user->id);
    	})
    	->count();

		$totalOfGamesWon = Game::where('winner_user_id',$user->id)
    	->count();

		$totalOfGamesLost = Game::where('loser_user_id',$user->id)
    	->count();

		$totalOfMatches = GameMatch::where(function ($query) use ($user) {
        	$query->where('player1_user_id', $user->id)
              ->orWhere('player2_user_id', $user->id);
    	})
    	->count();

		$totalOfMatchesWon = GameMatch::where('winner_user_id',$user->id)
    	->count();

		$totalOfMatchesLost = GameMatch::where('loser_user_id',$user->id)
    	->count();

		return response()->json([
			'totalOfGames' => $totalOfGames,
			'totalOfGamesWon' => $totalOfGamesWon,
			'totalOfGamesLost' => $totalOfGamesLost,
			'totalOfMatches' => $totalOfMatches,
			'totalOfMatchesWon' => $totalOfMatchesWon,
			'totalOfMatchesLost' => $totalOfMatchesLost,
		]);
	}
}
