import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Chip from '../../components/explore/Chip';
import { SegmentedControl } from '../../components/home/Filters';
import { colors, radius, shadow, spacing } from '../../components/home/theme';
import { AREA_UNITS, convertArea, MARLA_SIZES, toNumber, withCommas } from '../../components/tools/calc';
import ToolScreen, { Field } from '../../components/tools/ToolScreen';

const MARLA_OPTIONS = MARLA_SIZES.map((size) => ({ label: `${size} Sq. Ft.`, value: size }));

const AreaConverter = () => {
    const [text, setText] = useState('');
    const [unit, setUnit] = useState('Marla');
    const [marla, setMarla] = useState(MARLA_SIZES[0]);
    const value = toNumber(text);
    const valid = Number.isFinite(value) && value <= 1e12;

    return (
        <ToolScreen title="Area Converter">
            <Field
                label="Area"
                value={text}
                onChangeText={setText}
                placeholder="Enter a number"
                error={text.trim() && !valid ? 'Enter a number.' : ''}
            />

            <View style={styles.chips}>
                {AREA_UNITS.map((option) => (
                    <Chip key={option} label={option} active={unit === option} onPress={() => setUnit(option)} />
                ))}
            </View>

            <View style={styles.block}>
                <Text style={styles.label}>Size of 1 Marla</Text>
                <SegmentedControl options={MARLA_OPTIONS} value={marla} onChange={setMarla} />
                <Text style={styles.note}>Marla size differs by area. Confirm the local size.</Text>
            </View>

            <View style={styles.results}>
                {convertArea(valid ? value : 0, unit, marla).map((row, index) => (
                    <View key={row.unit} style={[styles.row, index > 0 && styles.divided]}>
                        <Text style={styles.unit}>{row.unit}</Text>
                        <Text style={styles.value} selectable>{valid ? withCommas(row.value, 4) : '-'}</Text>
                    </View>
                ))}
            </View>
        </ToolScreen>
    );
};

const styles = StyleSheet.create({
    chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.sm },
    block: { gap: spacing.sm },
    label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
    note: { fontSize: 13, color: colors.textSecondary },
    results: { paddingHorizontal: spacing.lg, backgroundColor: colors.card, borderRadius: radius.card, ...shadow },
    row: {
        flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
        columnGap: spacing.md, minHeight: 56, paddingVertical: spacing.sm,
    },
    divided: { borderTopWidth: 1, borderTopColor: colors.border },
    unit: { fontSize: 14, color: colors.textSecondary },
    value: { fontSize: 18, fontWeight: '700', color: colors.text },
});

export default AreaConverter;
