<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\FileController;
use App\Http\Controllers\GameController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\GameMatchController;
use App\Http\Controllers\StatisticsController;
use App\Http\Controllers\CoinController; // <-- ADICIONADO

Route::post('/users', [UserController::class, 'store']);
Route::post('/login', [AuthController::class, 'login']);


Route::get('/stats',[StatisticsController::class,'apiStats']);
Route::middleware('auth:sanctum')->group(function () {



    Route::get('/users/me', function (Request $request) {
        return $request->user();
    });

    Route::apiResource('users', UserController::class)->except(['store']);

	Route::post('/users/{user}/block', [UserController::class, 'blockToggle']);
	Route::post('/users/admin', [UserController::class, 'storeAdmin']);

    Route::post('logout', [AuthController::class, 'logout']);

    Route::prefix('files')->group(function () {
        Route::post('userphoto', [FileController::class, 'uploadUserPhoto']);
    });

    Route::patch('/users/{user}/photo-url', [UserController::class, 'patchPhotoURL']);

	//rotas das moedas
    Route::get('/coins/balance', [CoinController::class, 'balance']);
    Route::get('/coins/transactions', [CoinController::class, 'transactions']);
    Route::post('/coins/purchase', [CoinController::class, 'purchase']);
	Route::get('/coins',[CoinController::class,'index']);



	Route::get('/stats/purchase',[StatisticsController::class,'purchasesStats']);


	Route::get('/stats/games',[StatisticsController::class,'gamesMatchesStats']);

	Route::get('/purchases',[StatisticsController::class,'purchasesList']);

	Route::get('/leaderboard',[StatisticsController::class,'leaderBoard']);

	Route::get('/myStats',[StatisticsController::class,'myStats']);


	Route::get('/gamesRes',[StatisticsController::class,'totalQuantity']);
});

Route::apiResources([
    'games' => GameController::class,
    'matches' => GameMatchController::class,
]);

Route::get('/metadata', function (Request $request) {
    return [
        "name" => "API for Bisca game",
        "version" => "0.0.1"
    ];
});
