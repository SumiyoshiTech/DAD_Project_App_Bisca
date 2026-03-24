<?php

namespace App\Http\Controllers;

use App\Http\Requests\DeleteUserRequest;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Models\CoinTransaction;
use App\Models\CoinTransactionType;
use App\Models\Game;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

class UserController extends Controller
{
	/**
	 * Display a listing of the resource.
	 */
	public function index()
	{
		return UserResource::collection(User::all());
	}

	public function show(User $user){
		return $user;
	}
	/**
	 * Store a newly created resource in storage.
	 */
	public function store(StoreUserRequest $request)
	{
		$user = User::create($request->validated());

		// Recarregar o user da BD para obter os defaults (ex.: type = 'P')
		$user->refresh();

		// Bónus de boas-vindas: 10 coins para novos jogadores
		DB::transaction(function () use ($user) {

			if ($user->type !== 'P') {
				return;
			}

			$coins = 10;

			$user->increment('coins_balance', $coins);
			$user->save();
		});

		return new UserResource($user);
	}

	/**
	 * Update the specified resource in storage.
	 */
	public function update(UpdateUserRequest $request, User $user)
	{
		$user->update($request->validated());
		return new UserResource($user);
	}

	/**
	 * Remove the specified resource from storage.
	 */
	public function destroy(DeleteUserRequest $request, User $user)
	{
		$authUser = $request->user();

		if ($authUser === $user->id) {
			$request->validate([
				'password' => 'string',
			]);
			if (!( Hash::check($request->password, $authUser->password)))
			{
				return response()->json(['message' => 'Invalid password']);
			}
		}

		if ($authUser->id === $user->id && $user->type === 'A')
		{
			return response()->json(['message' => 'Admins cannot delete their own accounts'], 403);
		}

		if ( $authUser->id !== $user->id
			&& !($authUser->type === 'A' && $user->type !== 'A' ))
		{
			return response()->json(['message' => 'Forbidden'], 403);
		}

		$user->tokens()->delete();

		if (
			CoinTransaction::where('user_id',$user->id)->exists()
			|| Game::where('player1_user_id', $user->id)->orWhere('player2_user_id',$user->id)->exists()
		)
		{
			$user->delete();
		} else
		{
			User::withTrashed()->find($user->id)->forceDelete();
		}


		return response()->noContent();
	}

	public function blockToggle(Request $request, User $user)
	{
		$authUser = $request->user();

		if ( $authUser->id !== $user->id
			&& !($authUser->type === 'A' && $user->type !== 'A' ))
		{
			return response()->json(['message' => 'Forbidden'], 403);
		}

		$user->tokens()->delete();

		if ($user->blocked == true)
		{
			$user->blocked = false;
		} else
	   	{
			$user->blocked = true;
		}

		$user->save();


		return response()->noContent();
	}

	public function patchPhotoURL(Request $request, User $user)
	{
		$data = $request->validate(['photo_avatar_filename' => 'required|string']);
		if ($user->photo_avatar_filename) {
			if (Storage::disk('public')->exists('photos_avatars/' . $user->photo_avatar_filename)) {
				Storage::disk('public')->delete('photos_avatars/' . $user->photo_avatar_filename);
			}
		}
		$user->photo_avatar_filename = basename($data['photo_avatar_filename']);
		$user->save();
		return new UserResource($user);
		/*
		$data = $request->validate([
        	'photo_avatar_filename' => 'required|string',
    	]);

    // Remove avatar antigo
    	if ($user->photo_avatar_filename) {
        	$oldPath = 'photos_avatars/' . $user->photo_avatar_filename;

        	if (Storage::disk('public')->exists($oldPath)) {
            	Storage::disk('public')->delete($oldPath);
        	}
    	}

    // Salva apenas o nome do ficheiro
    	$user->photo_avatar_filename = basename($data['photo_avatar_filename']);
    	$user->save();

    	return new UserResource($user);
		*/
	}

	public function storeAdmin(StoreUserRequest $request)
	{
		$authUser = $request->user();

		if ($authUser->type !== 'A')
		{
			return response()->json(['message' => 'Forbidden'], 403);
		}

		$user = new User($request->validated());
		$user->type = 'A';
		$user->save();

		return new UserResource($user);
	}

}
