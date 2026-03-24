<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreGameRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Mais tarde podes limitar isto a users autenticados
        return true;
    }

    public function rules(): array
    {
        return [
            // '3' = Bisca de 3; '9' = Bisca de 9
            'type' => 'required|in:3,9',

            // Jogadores (IDs da tabela users)
            'player1_user_id' => 'sometimes|nullable|exists:users,id',
            'player2_user_id' => 'required|exists:users,id',


            // Empate?
            'is_draw' => 'sometimes|boolean',

            // Winner/loser (podem ser null enquanto o jogo não acabar)
            'winner_user_id' => 'sometimes|nullable|exists:users,id',
            'loser_user_id'  => 'sometimes|nullable|exists:users,id',

            // Este jogo pertence a uma match? (ou null para standalone)
            'match_id' => 'sometimes|nullable|exists:matches,id',

            // Estado do jogo
            'status' => 'required|in:Pending,Playing,Ended,Interrupted',

            // Datas e duração
            'began_at'   => 'sometimes|nullable|date',
            'ended_at'   => 'sometimes|nullable|date|after_or_equal:began_at',
            'total_time' => 'sometimes|nullable|numeric|min:0',

            // Pontos (0–120)
            'player1_points' => 'sometimes|nullable|integer|min:0|max:120',
            'player2_points' => 'sometimes|nullable|integer|min:0|max:120',

            // Campo JSON extra
            'custom' => 'sometimes|nullable|array',
        ];
    }

    public function messages(): array
    {
        return [
            'type.required' => 'O tipo de jogo é obrigatório.',
            'type.in'       => 'O tipo de jogo tem de ser 3 (Bisca de 3) ou 9 (Bisca de 9).',

            'status.required' => 'O estado do jogo é obrigatório.',
            'status.in'       => 'Estado inválido. Use Pending, Playing, Ended ou Interrupted.',

            'player1_user_id.exists' => 'O jogador 1 não existe.',
            'player2_user_id.exists' => 'O jogador 2 não existe.',
            'player2_user_id.different' => 'Os jogadores 1 e 2 têm de ser diferentes.',

            'winner_user_id.exists' => 'O utilizador vencedor não existe.',
            'loser_user_id.exists'  => 'O utilizador vencido não existe.',

            'match_id.exists' => 'A partida (match) indicada não existe.',

            'began_at.date' => 'A data de início é inválida.',
            'ended_at.date' => 'A data de fim é inválida.',
            'ended_at.after_or_equal' => 'A data de fim tem de ser posterior ou igual à de início.',

            'total_time.numeric' => 'O tempo total tem de ser numérico.',
            'total_time.min'     => 'O tempo total não pode ser negativo.',

            'player1_points.integer' => 'Os pontos do jogador 1 têm de ser inteiros.',
            'player2_points.integer' => 'Os pontos do jogador 2 têm de ser inteiros.',
        ];
    }
}
