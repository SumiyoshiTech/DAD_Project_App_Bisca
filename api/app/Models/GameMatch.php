<?php

namespace App\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class GameMatch extends Model
{
    use HasFactory;

    // a tabela da BD chama-se "matches"
    protected $table = 'matches';


    // segue o mesmo padrão do Game.php
    public $timestamps = false;

    protected $fillable = [
        'type',              // '3' ou '9'
        'player1_user_id',
        'player2_user_id',

        'winner_user_id',
        'loser_user_id',

        'status',            // Pending, Playing, Ended, Interrupted

        'stake',             // para G2 (coins), se usarem
        'began_at',
        'ended_at',
        'total_time',

        'player1_marks',
        'player2_marks',

        'player1_points',
        'player2_points',

        'custom',
    ];

    protected $casts = [
        'began_at' => 'datetime',
        'ended_at' => 'datetime',
        'custom'   => 'array',
    ];

    // um match tem muitos games
    public function games()
    {
        return $this->hasMany(Game::class, 'match_id');
    }
	public function winner()
    {
        return $this->belongsTo(User::class, "winner_user_id");
    }
	public function player1()
	{
		return $this->belongsTo(User::class, "player1_user_id");
	}
	public function player2()
	{
		return $this->belongsTo(User::class, "player2_user_id");
	}
	public function loser()
	{
		return $this->belongsTo(User::class, "loser_user_id");
	}
}
