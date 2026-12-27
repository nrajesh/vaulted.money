package com.vaultedmoney.app;

import android.os.Bundle;
import android.widget.EditText;
import android.widget.RadioButton;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;

/**
 * A small window to note money spent or received (amount, and payee if wanted)
 * without
 * opening the app. It shows nothing from the books, so the app lock does not
 * apply. The person checks the note on the Transactions screen.
 */
public class QuickNoteActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_quick_note);
        EditText amount = findViewById(R.id.quick_note_amount);
        EditText payee = findViewById(R.id.quick_note_payee);
        RadioButton income = findViewById(R.id.quick_note_income);
        findViewById(R.id.quick_note_cancel).setOnClickListener(view -> finish());
        findViewById(R.id.quick_note_save).setOnClickListener(view -> {
            String typed = amount.getText().toString().trim();
            // Zero, or separators alone, is not a payment.
            if (!typed.matches(".*[1-9].*")) {
                amount.setError(getString(R.string.quick_note_need_amount));
                return;
            }
            try {
                PaymentQueue.add(
                        this, typed, payee.getText().toString().trim(), income.isChecked());
            } catch (Exception error) {
                Toast.makeText(this, R.string.quick_note_failed, Toast.LENGTH_LONG).show();
                return;
            }
            Toast.makeText(this, R.string.quick_note_saved, Toast.LENGTH_LONG).show();
            finish();
        });
    }
}
