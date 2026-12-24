import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SegmentedControl } from '../../components/home/Filters';
import { formatPrice } from '../../components/home/formatPrice';
import { colors, radius, shadow, spacing } from '../../components/home/theme';
import { loan, toNumber, withCommas } from '../../components/tools/calc';
import ToolScreen, { Field } from '../../components/tools/ToolScreen';

const DOWN_OPTIONS = [{ label: 'Percent', value: true }, { label: 'Amount', value: false }];

// The amount in Lakh/Crore words, once it is big enough to have them
const words = (value) => (value >= 100000 ? formatPrice(value) : '');

const Amount = ({ label, value, big }) => (
    <View style={styles.amount}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, big && styles.big]} selectable>{`PKR ${withCommas(value)}`}</Text>
        {!!words(value) && <Text style={styles.label}>{words(value)}</Text>}
    </View>
);

const LoanCalculator = () => {
    const [form, setForm] = useState({ price: '', down: '', downIsPercent: true, rate: '', years: '' });
    const set = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));
    const { errors, result } = loan(form);

    const price = toNumber(form.price);
    const down = toNumber(form.down);
    const downAmount = form.downIsPercent ? (price * down) / 100 : down;

    return (
        <ToolScreen title="Loan Calculator">
            <Field label="Property price (PKR)" value={form.price} onChangeText={set('price')} error={errors.price} hint={words(price)} />

            <View style={styles.block}>
                <SegmentedControl
                    options={DOWN_OPTIONS}
                    value={form.downIsPercent}
                    onChange={(downIsPercent) => setForm((current) => ({ ...current, downIsPercent, down: '' }))}
                />
                <Field
                    label={form.downIsPercent ? 'Down payment (%)' : 'Down payment (PKR)'}
                    value={form.down}
                    onChangeText={set('down')}
                    error={errors.down}
                    hint={words(downAmount)}
                />
            </View>

            <Field label="Yearly rate (%)" value={form.rate} onChangeText={set('rate')} error={errors.rate} />
            <Field label="Years" value={form.years} onChangeText={set('years')} error={errors.years} />

            {result ? (
                <View style={styles.results}>
                    <Amount label={`Monthly instalment (${result.months} months)`} value={result.instalment} big />
                    <Amount label="Loan amount" value={result.amount} />
                    <Amount label="Total markup" value={result.markup} />
                    <Amount label="Total payment (without down payment)" value={result.total} />
                </View>
            ) : (
                <Text style={styles.label}>Fill in the price, rate and years to see the instalment.</Text>
            )}

            <Text style={styles.label}>Estimate only. Confirm with your bank.</Text>
        </ToolScreen>
    );
};

const styles = StyleSheet.create({
    block: { gap: spacing.md },
    results: { padding: spacing.lg, gap: spacing.lg, backgroundColor: colors.card, borderRadius: radius.card, ...shadow },
    amount: { gap: 2 },
    label: { fontSize: 13, color: colors.textSecondary },
    value: { fontSize: 18, fontWeight: '700', color: colors.text },
    big: { fontSize: 28, color: colors.primary },
});

export default LoanCalculator;
