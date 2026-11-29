package et.bingo.app;

import java.util.HashSet;
import java.util.Set;

public class FinanceLedgerService {
    public static final double CARD_PRICE = 10.0;
    public static final double WINNER_SHARE = 0.80;
    public static final double MIN_DEPOSIT = 10.0;
    public static final double MAX_DEPOSIT = 5000.0;
    public static final double MIN_WITHDRAW = 10.0;
    public static final double MAX_WITHDRAW = 50000.0;
    public static final String TELEBIRR_PIN = "050050";

    private double totalBalance;
    private double withdrawableBalance;
    private final Set<String> usedReceiptIds = new HashSet<>();

    public FinanceLedgerService(double initialBalance, double initialWithdrawable) {
        this.totalBalance = initialBalance;
        this.withdrawableBalance = initialWithdrawable;
    }

    public synchronized String deposit(String senderRail, String channel, double amount, String receiptId) {
        boolean isTelebirrChannel = channel.startsWith("telebirr");
        if ((isTelebirrChannel && !"telebirr".equalsIgnoreCase(senderRail))
                || (!isTelebirrChannel && !"cbe".equalsIgnoreCase(senderRail))) {
            return "ERROR: Same-rail transfer required (Telebirr-to-Telebirr or CBE-to-CBE).";
        }
        if (amount < MIN_DEPOSIT || amount > MAX_DEPOSIT) {
            return "ERROR: Deposit amount must be between 10 and 5,000 ETB.";
        }
        String normalizedRef = receiptId == null ? "" : receiptId.trim().toUpperCase();
        if (normalizedRef.isEmpty() || usedReceiptIds.contains(normalizedRef)) {
            return "ERROR: Receipt is missing or already redeemed.";
        }
        usedReceiptIds.add(normalizedRef);
        totalBalance += amount;
        return "OK: Credited " + amount + " ETB [" + normalizedRef + "]";
    }

    public synchronized String withdraw(double amount, String pin) {
        if (!TELEBIRR_PIN.equals(pin)) {
            return "ERROR: Invalid Telebirr PIN.";
        }
        if (amount < MIN_WITHDRAW || amount > MAX_WITHDRAW) {
            return "ERROR: Withdrawal must be between 10 and 50,000 ETB.";
        }
        if (amount > withdrawableBalance || amount > totalBalance) {
            return "ERROR: Balance insufficient.";
        }
        withdrawableBalance -= amount;
        totalBalance -= amount;
        return "OK: Withdrew " + amount + " ETB to registered Telebirr.";
    }

    public double getTotalBalance() { return totalBalance; }
    public double getWithdrawableBalance() { return withdrawableBalance; }
}
