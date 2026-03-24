<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreGameMatchRequest extends FormRequest
{
    public function authorize(): bool
    {
        // mais tarde podes limitar a users autenticados
        return true;
    }

    public function rules(): array
    {
        return [
            'type' => 'required|in:3,9',

            'player1_user_id' => 'required|exists:users,id',
            'player2_user_id' => 'required|exists:users,id|different:player1_user_id',

            'winner_user_id' => 'sometimes|nullable|exists:users,id',
            'loser_user_id'  => 'sometimes|nullable|exists:users,id',

            'status' => 'required|in:Pending,Playing,Ended,Interrupted',

            'stake' => 'sometimes|nullable|numeric|min:0',

            'began_at'   => 'sometimes|nullable|date',
            'ended_at'   => 'sometimes|nullable|date|after_or_equal:began_at',
            'total_time' => 'sometimes|nullable|numeric|min:0',

            'player1_marks' => 'sometimes|nullable|integer|min:0',
            'player2_marks' => 'sometimes|nullable|integer|min:0',

            // pontos acumulados no match
            'player1_points' => 'sometimes|nullable|integer|min:0',
            'player2_points' => 'sometimes|nullable|integer|min:0',

            'custom' => 'sometimes|nullable|array',
        ];
    }

    public function messages(): array
    {
        return [
            'type.required' => 'O tipo de match é obrigatório.',
            'type.in'       => 'O tipo tem de ser 3 (Bisca de 3) ou 9 (Bisca de 9).',

            'player1_user_id.required' => 'O jogador 1 é obrigatório.',
            'player2_user_id.required' => 'O jogador 2 é obrigatório.',
            'player1_user_id.exists'   => 'O jogador 1 não existe.',
            'player2_user_id.exists'   => 'O jogador 2 não existe.',
            'player2_user_id.different' => 'Os jogadores 1 e 2 têm de ser diferentes.',

            'winner_user_id.exists' => 'O utilizador vencedor não existe.',
            'loser_user_id.exists'  => 'O utilizador vencido não existe.',

            'status.required' => 'O estado do match é obrigatório.',
            'status.in'       => 'Estado inválido. Use Pending, Playing, Ended ou Interrupted.',

            'stake.numeric' => 'A stake tem de ser um valor numérico.',
            'stake.min'     => 'A stake não pode ser negativa.',

            'began_at.date'           => 'A data de início é inválida.',
            'ended_at.date'           => 'A data de fim é inválida.',
            'ended_at.after_or_equal' => 'A data de fim tem de ser posterior ou igual à de início.',

            'total_time.numeric' => 'O tempo total tem de ser numérico.',
            'total_time.min'     => 'O tempo total não pode ser negativo.',

            'player1_marks.integer' => 'As marks do jogador 1 têm de ser inteiras.',
            'player2_marks.integer' => 'As marks do jogador 2 têm de ser inteiras.',

            'player1_points.integer' => 'Os pontos do jogador 1 têm de ser inteiros.',
            'player2_points.integer' => 'Os pontos do jogador 2 têm de ser inteiros.',
        ];
    }
}
