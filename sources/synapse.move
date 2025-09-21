module synapse::synapse {

    use std::option;
    use std::vector;
    use sui::transfer;
    use sui::tx_context::{Self, TxContext};
    use sui::object::{Self, UID};
    use sui::balance;
    use sui::coin;
    use sui::event;

    /// Event when SYN is minted
    struct SynMinted has copy, drop {
        recipient: address,
        amount: u64,
    }

    /// Event when SYN is redeemed
    struct SynRedeemed has copy, drop {
        redeemer: address,
        sui_amount: u64,
        syn_amount: u64,
    }

    /// Treasury object that manages SYN and holds SUI
    struct Treasury has key {
        id: UID,
        total_syn_supply: u64,
        owner: address,
    }

    /// Simple registry to prevent multiple claims
    struct VoucherRegistry has key {
        id: UID,
        claimed: vector<address>,
    }

    /// Phantom token to represent SYN
    struct SYN has drop {}

    /// === INIT FUNCTIONS ===

    public entry fun init_treasury(ctx: &mut TxContext): Treasury {
        Treasury {
            id: object::new(ctx),
            total_syn_supply: 0,
            owner: tx_context::sender(ctx),
        }
    }

    public entry fun init_voucher_registry(ctx: &mut TxContext): VoucherRegistry {
        VoucherRegistry {
            id: object::new(ctx),
            claimed: vector::empty<address>(),
        }
    }

    /// === MINT SYN AFTER COURSE ===
    /// Example: 10 $SYN reward
    public entry fun reward_course(
        treasury: &mut Treasury,
        registry: &mut VoucherRegistry,
        recipient: address,
        amount: u64,
        ctx: &mut TxContext
    ) {
        // Prevent double-claim
        let already = contains(&registry.claimed, recipient);
        assert!(!already, 0);

        vector::push_back(&mut registry.claimed, recipient);
        treasury.total_syn_supply = treasury.total_syn_supply + amount;

        let syn_coin = coin::mint<SYN>(amount, ctx);
        transfer::public_transfer(syn_coin, recipient);

        event::emit(SynMinted { recipient, amount });
    }

    /// === TAP TO EARN ===
    /// Each tap gives 0.001 SYN
    public entry fun tap_to_earn(
        treasury: &mut Treasury,
        recipient: address,
        taps: u64,
        ctx: &mut TxContext
    ) {
        let amount = taps * 1; // 1 = 0.001 SYN, we can use decimals in frontend
        treasury.total_syn_supply = treasury.total_syn_supply + amount;

        let syn_coin = coin::mint<SYN>(amount, ctx);
        transfer::public_transfer(syn_coin, recipient);

        event::emit(SynMinted { recipient, amount });
    }

    /// === REDEEM SYN FOR SUI ===
    /// 1000 SYN = 1 SUI
    public entry fun redeem_syn(
        treasury: &mut Treasury,
        syn_coin: coin::Coin<SYN>,
        ctx: &mut TxContext
    ) {
        let syn_amount = coin::value(&syn_coin);
        let sui_equivalent = syn_amount / 1000;

        // Burn SYN
        coin::burn(syn_coin);

        // Transfer SUI
        let sui_coin = coin::withdraw<Treasury, SUI>(&mut treasury.id, sui_equivalent, ctx);
        transfer::public_transfer(sui_coin, tx_context::sender(ctx));

        event::emit(SynRedeemed {
            redeemer: tx_context::sender(ctx),
            sui_amount: sui_equivalent,
            syn_amount,
        });
    }

    /// === HELPER ===
    fun contains(vec: &vector<address>, addr: address): bool {
        let len = vector::length(vec);
        let mut i = 0;
        while (i < len) {
            let a = *vector::borrow(vec, i);
            if (a == addr) return true;
            i = i + 1;
        };
        false
    }
}
