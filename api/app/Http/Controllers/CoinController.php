<?php

namespace App\Http\Controllers;

use App\Models\CoinTransaction;
use App\Models\CoinTransactionType;
use App\Models\CoinPurchase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class CoinController extends Controller
{
	//Devolve o historico de todas a transações do app
	public function index(Request $request){
		$query = CoinTransaction::with(['type', 'user']);

    /**if ($request->filled('type') && in_array($request->type, ['C', 'D'])) {
        $query->whereHas('transactionType', function ($q) use ($request) {
            $q->where('type', $request->type);
        });
    }*/

	if ($request->filled('type')) {
    $query->whereHas('type', function ($q) use ($request) {
        $q->where('type', $request->type);
    	});
	}

	if ($request->filled('user')) {
    $query->whereHas('user', function ($q) use ($request) {
        $q->where('name', 'like', '%' . $request->user . '%');
    });
	}






    $sortField = $request->input('sort_by', 'transaction_datetime');
    $sortDirection = $request->input('sort_direction', 'desc');


    $allowedSortFields = ['transaction_datetime'];

    if (in_array($sortField, $allowedSortFields)) {
        $query->orderBy($sortField, $sortDirection);
    }

    $perPage = $request->input('per_page', 15);

    $coinTransactions = $query->paginate($perPage);

    return response()->json($coinTransactions);
	}

    // Devolve o saldo do user (quantos coins o utilizador tem)
    public function balance(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'coins_balance' => $user->coins_balance,
        ]);
    }

    // Devolve o histórico de transações
    public function transactions(Request $request)
    {
        $user = $request->user();

        // pega todas transações do user + o tipo da transação
        $transactions = CoinTransaction::with('type')
            ->where('user_id', $user->id)
            ->orderByDesc('transaction_datetime')
            ->get();

        return response()->json($transactions);
    }

    // Compra de coins (via Payment Gateway API)
    public function purchase(Request $request)
    {
        // validar dados recebidos (regras gerais)
        $data = $request->validate([
            'euros'             => 'required|integer|min:1|max:99',
            'payment_type'      => 'required|in:MBWAY,PAYPAL,IBAN,MB,VISA',
            'payment_reference' => 'required|string|max:30',
        ]);

        $user = $request->user();

        // 🔍 validação extra da referência consoante o tipo de pagamento
        $referenceError = $this->validatePaymentReference(
            $data['payment_type'],
            $data['payment_reference']
        );

        if ($referenceError) {
            return response()->json([
                'message' => $referenceError,
            ], 422);
        }

        // preparar dados para enviar ao Payment Gateway
        $payload = [
            'type'      => $data['payment_type'],
            'reference' => $data['payment_reference'],
            'value'     => $data['euros'],
        ];

        // chamar api externa
        $response = Http::withOptions(['verify' => false])
            ->post('https://dad-payments-api.vercel.app/api/debit', $payload);

        // se a API externa falhar (erro 400/422/500/etc)
        if (!$response->successful()) {
            $rawError = $response->json()['message'] ?? 'invalid reference';

            // mensagens mais amigáveis por tipo de pagamento
            $prettyErrors = [
                'MBWAY' => 'Número de telemóvel MB WAY inválido (deve ter 9 dígitos).',
                'PAYPAL' => 'Email PayPal inválido.',
                'VISA' => 'Número de cartão VISA inválido (16 dígitos).',
                'IBAN' => 'IBAN inválido (2 letras + 23 dígitos).',
                'MB' => 'Referência Multibanco inválida.',
            ];

            // se houver mensagem traduzida para este tipo, usa; senão usa a original
            $errorMessage = $prettyErrors[$data['payment_type']] ?? $rawError;

            return response()->json([
                'message' => "Pagamento recusado: $errorMessage",
            ], 400);
        }

        // 1€ = 10 coins
        $coins = $data['euros'] * 10;

        // guardar tudo de forma segura (transação BD)
        DB::transaction(function () use ($user, $data, $coins) {

            // tipo "Coin purchase" vem seeded na migration initial
            $type = CoinTransactionType::where('name', 'Coin purchase')->firstOrFail();

            // criar movimento financeiro (coin_transactions)
            $transaction = CoinTransaction::create([
                'transaction_datetime'      => now(),
                'user_id'                   => $user->id,
                'match_id'                  => null,
                'game_id'                   => null,
                'coin_transaction_type_id'  => $type->id,
                'coins'                     => $coins,
            ]);

            // atualizar saldo do utilizador
            $user->increment('coins_balance', $coins);

            // registo da compra (coin_purchases)
            CoinPurchase::create([
                'purchase_datetime'   => now(),
                'user_id'             => $user->id,
                'coin_transaction_id' => $transaction->id,
                'euros'               => $data['euros'],
                'payment_type'        => $data['payment_type'],
                'payment_reference'   => $data['payment_reference'],
            ]);
        });

        return response()->json([
            'message' => 'Compra de coins efetuada com sucesso.',
        ], 201);
    }

    // Validação específica da referência por tipo de pagamento
    private function validatePaymentReference(string $type, string $reference): ?string
    {
        switch ($type) {
            case 'MBWAY':
                // 9 dígitos, começar por 9
                if (!preg_match('/^9\d{8}$/', $reference)) {
                    return 'Referência MB WAY inválida: o número deve ter 9 dígitos e começar por 9.';
                }
                break;

            case 'PAYPAL':
                // email minimamente válido
                if (!filter_var($reference, FILTER_VALIDATE_EMAIL)) {
                    return 'Referência PayPal inválida: email inválido.';
                }
                break;

            case 'IBAN':
                // 2 letras + 23 dígitos
                if (!preg_match('/^[A-Z]{2}[0-9]{23}$/', strtoupper($reference))) {
                    return 'Referência IBAN inválida: deve ter 2 letras seguidas de 23 dígitos.';
                }
                break;

            case 'MB':
                // Multibanco: 5 dígitos (entidade) + '-' + 9 dígitos (referência)
                if (!preg_match('/^[0-9]{5}-[0-9]{9}$/', $reference)) {
                    return 'Referência Multibanco inválida: deve ter 5 dígitos de entidade, hífen, e 9 dígitos de referência (ex.: 45634-123456789).';
                }
                break;

            case 'VISA':
               // cartão VISA: 16 dígitos a começar por 4
                if (!preg_match('/^4[0-9]{15}$/', $reference)) {
                    return 'Referência VISA inválida: o número do cartão deve ter 16 dígitos e começar por 4.';
                }
                break;
        }

        return null;
    }
}
