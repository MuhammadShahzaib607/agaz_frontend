import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator, Alert, Image, Keyboard, KeyboardAvoidingView, Platform, Pressable,
    ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRouter } from 'expo-router';
import { usePreventRemove } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BASE_URL } from '../utils/constants';
import { formatPrice } from '../../components/home/formatPrice';

const MAX_PHOTOS = 5;

const INITIAL_FORM = {
    title: '', desc: '', price: '', address: '', city: '', state: '', country: 'Pakistan', phone: '',
    bedrooms: '', bathrooms: '', areaSize: '', parking: '',
    propertyType: 'House', purpose: 'For Sale', sizePostfix: 'Marla', status: 'Available',
    utilities: { electricity: false, gas: false, water: false },
    security: { cctv: false, guard: false, gatedCommunity: false },
    extraFeatures: { gym: false, swimmingPool: false, garden: false, kidsPlayArea: false }
};

const STEPS = [
    { title: 'What are you listing?', subtitle: 'Choose the purpose, type and location.' },
    { title: 'Property details', subtitle: 'Clear details bring better enquiries.' },
    { title: 'Photos and contact', subtitle: 'Show the property and how to reach you.' },
];

// Listed in screen order, so the first missing field is the first one on screen
const REQUIRED_BY_STEP = [
    { address: 'Address is required.', city: 'City is required.' },
    {
        title: 'Title is required.',
        desc: 'Description is required.',
        price: 'Price is required.',
        areaSize: 'Area size is required.',
    },
    { images: 'Add at least one photo.', phone: 'Phone number is required.' },
];

const PURPOSES = [
    { value: 'For Sale', icon: 'pricetag-outline' },
    { value: 'For Rent', icon: 'key-outline' },
];

const PROPERTY_TYPES = [
    { value: 'House', icon: 'home-outline' },
    { value: 'Apartment', icon: 'business-outline' },
    { value: 'Plot', icon: 'map-outline' },
    { value: 'Commercial', icon: 'storefront-outline' },
    { value: 'Office', icon: 'briefcase-outline' },
];

const SIZE_UNITS = ['Marla', 'Kanal', 'Sq. Ft.', 'Sq. Yd.'];
const STATUS_OPTIONS = ['Available', 'Sold', 'Pending'];

const ROOM_FIELDS = [
    { field: 'bedrooms', label: 'Bedrooms' },
    { field: 'bathrooms', label: 'Bathrooms' },
    { field: 'parking', label: 'Parking' },
];

const AMENITY_GROUPS = [
    {
        key: 'utilities',
        title: 'Utilities',
        items: [
            { key: 'electricity', label: 'Electricity', icon: 'flash-outline' },
            { key: 'gas', label: 'Gas', icon: 'fire' },
            { key: 'water', label: 'Water', icon: 'water-outline' },
        ],
    },
    {
        key: 'security',
        title: 'Security',
        items: [
            { key: 'cctv', label: 'CCTV', icon: 'cctv' },
            { key: 'guard', label: 'Guard', icon: 'shield-account-outline' },
            { key: 'gatedCommunity', label: 'Gated Community', icon: 'gate' },
        ],
    },
    {
        key: 'extraFeatures',
        title: 'Extra features',
        items: [
            { key: 'gym', label: 'Gym', icon: 'dumbbell' },
            { key: 'swimmingPool', label: 'Swimming Pool', icon: 'pool' },
            { key: 'garden', label: 'Garden', icon: 'flower-outline' },
            { key: 'kidsPlayArea', label: 'Kids Play Area', icon: 'baby-face-outline' },
        ],
    },
];

const COLORS = {
    background: '#F8FAF8',
    card: '#FFFFFF',
    cardBorder: '#EEF1EE',
    inputBorder: '#E3E8E3',
    accent: '#1B5E20',
    accentLight: '#E8F5E9',
    text: '#1A1A1A',
    secondary: '#666666',
    placeholder: '#8A948C',
    error: '#C62828',
};

// 9000000 -> "90 Lakh", 12500000 -> "1.25 Crore" (display only)
const priceInWords = (price) => {
    const value = Number(price.replace(/,/g, ''));
    if (!Number.isFinite(value) || value <= 0) return '';
    return formatPrice(value).replace(/^PKR /, '');
};

const ErrorText = ({ children }) => (
    children ? <Text style={styles.errorText} accessibilityLiveRegion="polite">{children}</Text> : null
);

const Label = ({ text, required }) => (
    <Text style={styles.label}>
        {text}
        {required ? <Text style={styles.requiredMark}> *</Text> : null}
    </Text>
);

const Field = ({ label, required, error, hint, prefix, multiline, wrapperRef, onFocus, ...inputProps }) => {
    const [focused, setFocused] = useState(false);

    return (
        <View ref={wrapperRef} style={styles.field} collapsable={false}>
            <Label text={label} required={required} />
            <View style={[styles.inputBox, !!error && styles.inputBoxError, focused && styles.inputBoxFocused]}>
                {prefix ? <Text style={styles.inputPrefix}>{prefix}</Text> : null}
                <TextInput
                    {...inputProps}
                    style={[styles.input, multiline && styles.inputMultiline]}
                    multiline={multiline}
                    textAlignVertical={multiline ? 'top' : 'center'}
                    placeholderTextColor={COLORS.placeholder}
                    selectionColor={COLORS.accent}
                    cursorColor={COLORS.accent}
                    accessibilityLabel={label}
                    onFocus={() => { setFocused(true); onFocus?.(); }}
                    onBlur={() => setFocused(false)}
                />
            </View>
            {hint ? <Text style={styles.hint}>{hint}</Text> : null}
            <ErrorText>{error}</ErrorText>
        </View>
    );
};

const Chip = ({ label, icon, selected, onPress, style }) => (
    <Pressable
        style={[styles.chip, style, selected && styles.selected]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected }}
    >
        {icon ? (
            <MaterialCommunityIcons name={icon} size={18} color={selected ? COLORS.accent : COLORS.secondary} />
        ) : null}
        <Text style={[styles.chipText, selected && styles.selectedText]}>{label}</Text>
    </Pressable>
);

const OptionTile = ({ label, icon, selected, onPress, style }) => (
    <Pressable
        style={[styles.tile, style, selected && styles.selected]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected }}
    >
        <Ionicons name={icon} size={26} color={selected ? COLORS.accent : COLORS.secondary} />
        <Text style={[styles.tileText, selected && styles.selectedText]}>{label}</Text>
    </Pressable>
);

const StepperRow = ({ label, value, onChange, divider }) => (
    <View style={[styles.stepperRow, divider && styles.divider]}>
        <Text style={styles.stepperLabel}>{label}</Text>
        <View style={styles.stepper}>
            <Pressable
                style={[styles.stepButton, value <= 0 && styles.dimmed]}
                onPress={() => onChange(-1)}
                disabled={value <= 0}
                accessibilityRole="button"
                accessibilityLabel={`Decrease ${label.toLowerCase()}`}
            >
                <Ionicons name="remove" size={20} color={COLORS.text} />
            </Pressable>
            <Text style={styles.stepValue} accessibilityLabel={`${label}: ${value}`}>{value}</Text>
            <Pressable
                style={styles.stepButton}
                onPress={() => onChange(1)}
                accessibilityRole="button"
                accessibilityLabel={`Increase ${label.toLowerCase()}`}
            >
                <Ionicons name="add" size={20} color={COLORS.accent} />
            </Pressable>
        </View>
    </View>
);

const ListProperty = () => {
    const router = useRouter();
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();

    const [step, setStep] = useState(0);
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [selectedImages, setSelectedImages] = useState([]);
    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState('');
    const [loading, setLoading] = useState(false);
    const [progress, setProgress] = useState('');
    const [posted, setPosted] = useState(false);
    const [keyboardOpen, setKeyboardOpen] = useState(false);

    const submittingRef = useRef(false); // blocks a second tap before the button re-renders
    const scrollRef = useRef(null);
    const contentRef = useRef(null);
    const fieldRefs = useRef({});
    const focusedField = useRef(null);

    useEffect(() => {
        const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
        const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
        return () => { show.remove(); hide.remove(); };
    }, []);

    const hasData = selectedImages.length > 0 || Object.keys(INITIAL_FORM).some((key) => {
        if (ROOM_FIELDS.some(({ field }) => field === key)) return Number(formData[key]) > 0;
        return JSON.stringify(formData[key]) !== JSON.stringify(INITIAL_FORM[key]);
    });

    const goToStep = (next) => {
        focusedField.current = null;
        Keyboard.dismiss();
        setErrors({});
        setSubmitError('');
        setStep(next);
    };

    // Android back, the back arrow and the iOS swipe all come through here
    usePreventRemove(!posted && (loading || step > 0 || hasData), ({ data }) => {
        if (submittingRef.current) return;
        if (step > 0) {
            goToStep(step - 1);
            return;
        }
        Alert.alert('Discard this listing?', 'What you entered will be lost.', [
            { text: 'Keep editing', style: 'cancel' },
            { text: 'Discard', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
        ]);
    });

    // Runs once the guard above has been switched off by `posted`
    useEffect(() => {
        if (!posted) return;
        Alert.alert("Success", "Property listed successfully!");
        router.dismissTo("/");
    }, [posted, router]);

    const handleBack = () => {
        if (submittingRef.current) return;
        if (step > 0) goToStep(step - 1);
        else if (router.canGoBack()) router.back();
        else router.replace('/');
    };

    const scrollToField = (key) => {
        const field = fieldRefs.current[key];
        if (!field || !contentRef.current) return;
        field.measureLayout(contentRef.current, (x, y) => {
            scrollRef.current?.scrollTo({ y: Math.max(0, y - 16), animated: true });
        });
    };

    const fieldRef = (key) => (node) => {
        fieldRefs.current[key] = node;
    };

    const focusField = (key) => () => {
        focusedField.current = key;
        if (keyboardOpen) scrollToField(key);
    };

    // The visible area shrinks when the keyboard opens, so bring the active input back into view
    const handleScrollLayout = () => {
        const key = focusedField.current;
        if (key && fieldRefs.current[key]) requestAnimationFrame(() => scrollToField(key));
    };

    const clearError = (key) => {
        setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
        setSubmitError('');
    };

    const updateField = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        clearError(field);
    };

    const changeRoom = (field, delta) => {
        setFormData((prev) => ({ ...prev, [field]: String(Math.max(0, (Number(prev[field]) || 0) + delta)) }));
        setSubmitError('');
    };

    const toggleAmenity = (group, key) => {
        setFormData((prev) => ({ ...prev, [group]: { ...prev[group], [key]: !prev[group][key] } }));
        setSubmitError('');
    };

    const pickImages = async () => {
        const remaining = MAX_PHOTOS - selectedImages.length;
        if (remaining <= 0) return;

        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsMultipleSelection: true,
                selectionLimit: remaining,
                quality: 0.7,
            });

            if (!result.canceled) {
                setSelectedImages((prev) => [...prev, ...result.assets].slice(0, MAX_PHOTOS));
                clearError('images');
            }
        } catch (error) {
            Alert.alert('Could not open photos', error.message);
        }
    };

    const removeImage = (index) => {
        setSelectedImages((prev) => prev.filter((_, i) => i !== index));
        setSubmitError('');
    };

    const uploadImagesToCloudinary = async () => {
        const imageUrls = [];
        for (const [index, img] of selectedImages.entries()) {
            setProgress(`Uploading photo ${index + 1} of ${selectedImages.length}...`);
            try {
                const data = new FormData();

                if (Platform.OS === 'web') {
                    const response = await fetch(img.uri);
                    const blob = await response.blob();
                    data.append('file', blob);
                } else {
                    data.append('file', { uri: img.uri, type: 'image/jpeg', name: 'property.jpg' });
                }

                data.append('upload_preset', 'RealState_AGAZ');
                data.append('cloud_name', 'djibo67mg');

                const res = await fetch('https://api.cloudinary.com/v1_1/djibo67mg/image/upload', {
                    method: 'POST',
                    body: data,
                });
                const file = await res.json();
                if (!file.secure_url) throw new Error(file.error?.message || `Upload failed (${res.status})`);
                imageUrls.push(file.secure_url);
            } catch (err) {
                console.log("Cloudinary Error:", err);
                throw new Error(`Photo ${index + 1} could not be uploaded: ${err.message}`);
            }
        }
        return imageUrls;
    };

    const findMissing = () => {
        const missing = {};
        Object.entries(REQUIRED_BY_STEP[step]).forEach(([key, message]) => {
            const empty = key === 'images' ? selectedImages.length === 0 : !formData[key];
            if (empty) missing[key] = message;
        });
        return missing;
    };

    // Shows the messages for this step and scrolls to the first one
    const stepIsComplete = () => {
        const missing = findMissing();
        const [first] = Object.keys(missing);
        if (!first) return true;
        setErrors(missing);
        requestAnimationFrame(() => scrollToField(first));
        return false;
    };

    const showFailure = (message) => {
        setSubmitError(message);
        Alert.alert('Could not post property', message);
    };

    const handleListProperty = async () => {
        if (submittingRef.current || !stepIsComplete()) return;

        submittingRef.current = true;
        focusedField.current = null;
        Keyboard.dismiss();
        setErrors({});
        setSubmitError('');
        setLoading(true);

        let success = false;
        try {
            const uploadedUrls = await uploadImagesToCloudinary();
            setProgress('Posting...');
            const token = await AsyncStorage.getItem('userToken');

            // --- DATA SANITIZATION (Exact match for your Schema) ---
            const finalData = {
                ...formData,
                state: formData.state || 'N/A', // Schema requires string
                country: formData.country || 'Pakistan',
                images: uploadedUrls,
                price: Number(formData.price),
                bedrooms: Number(formData.bedrooms) || 0,
                bathrooms: Number(formData.bathrooms) || 0,
                areaSize: Number(formData.areaSize),
                parking: Number(formData.parking) || 0
            };

            const res = await axios.post(`${BASE_URL}/property/list-property`, finalData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (res.data.success) {
                success = true;
                setPosted(true);
            } else {
                showFailure(res.data.message || 'The server did not accept the listing.');
            }
        } catch (error) {
            console.log("Full Error Detail:", error.response?.data);
            showFailure(error.response?.data?.message || error.message);
        } finally {
            // After a successful post the button stays locked until the screen closes
            if (!success) {
                submittingRef.current = false;
                setLoading(false);
                setProgress('');
            }
        }
    };

    const handleContinue = () => {
        if (step === STEPS.length - 1) handleListProperty();
        else if (stepIsComplete()) goToStep(step + 1);
    };

    const inputProps = (key) => ({
        value: formData[key],
        onChangeText: (value) => updateField(key, value),
        error: errors[key],
        wrapperRef: fieldRef(key),
        onFocus: focusField(key),
    });

    const renderStepOne = () => (
        <>
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Purpose</Text>
                <View style={styles.purposeRow}>
                    {PURPOSES.map(({ value, icon }) => (
                        <OptionTile
                            key={value}
                            label={value}
                            icon={icon}
                            style={styles.purposeCard}
                            selected={formData.purpose === value}
                            onPress={() => updateField('purpose', value)}
                        />
                    ))}
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Property type</Text>
                <View style={styles.typeGrid}>
                    {PROPERTY_TYPES.map(({ value, icon }) => (
                        <OptionTile
                            key={value}
                            label={value}
                            icon={icon}
                            style={styles.typeTile}
                            selected={formData.propertyType === value}
                            onPress={() => updateField('propertyType', value)}
                        />
                    ))}
                </View>
            </View>

            <View style={styles.card}>
                <Text style={styles.sectionTitle}>Location</Text>
                <Field label="Address" required placeholder="House, street, area" {...inputProps('address')} />
                <Field label="City" required placeholder="e.g. Lahore" {...inputProps('city')} />
                <Field label="State (optional)" placeholder="e.g. Punjab" {...inputProps('state')} />
                <Field label="Country" placeholder="Pakistan" {...inputProps('country')} />
            </View>
        </>
    );

    const renderStepTwo = () => (
        <>
            <View style={styles.card}>
                <Field label="Title" required placeholder="e.g. 10 Marla house in DHA" {...inputProps('title')} />
                <Field
                    label="Description"
                    required
                    multiline
                    placeholder="Condition, features and nearby places"
                    {...inputProps('desc')}
                />
            </View>

            <View style={styles.card}>
                <Field
                    label="Price"
                    required
                    prefix="PKR"
                    placeholder="0"
                    keyboardType="numeric"
                    hint={priceInWords(formData.price)}
                    {...inputProps('price')}
                />
                <Field label="Area size" required placeholder="e.g. 10" keyboardType="numeric" {...inputProps('areaSize')} />
                <View style={styles.unitRow}>
                    {SIZE_UNITS.map((unit) => (
                        <Chip
                            key={unit}
                            label={unit}
                            style={styles.unitChip}
                            selected={formData.sizePostfix === unit}
                            onPress={() => updateField('sizePostfix', unit)}
                        />
                    ))}
                </View>
            </View>

            <View style={[styles.card, styles.stepperCard]}>
                {ROOM_FIELDS.map(({ field, label }, index) => (
                    <StepperRow
                        key={field}
                        label={label}
                        value={Number(formData[field]) || 0}
                        onChange={(delta) => changeRoom(field, delta)}
                        divider={index > 0}
                    />
                ))}
            </View>

            <View style={styles.card}>
                <Text style={styles.sectionTitle}>Amenities</Text>
                {AMENITY_GROUPS.map((group) => (
                    <View key={group.key} style={styles.field}>
                        <Text style={styles.label}>{group.title}</Text>
                        <View style={styles.chipWrap}>
                            {group.items.map((item) => (
                                <Chip
                                    key={item.key}
                                    label={item.label}
                                    icon={item.icon}
                                    selected={formData[group.key][item.key]}
                                    onPress={() => toggleAmenity(group.key, item.key)}
                                />
                            ))}
                        </View>
                    </View>
                ))}
            </View>
        </>
    );

    const renderStepThree = () => {
        const cover = selectedImages[0];

        return (
            <>
                <View ref={fieldRef('images')} style={styles.card} collapsable={false}>
                    <View style={styles.rowBetween}>
                        <Text style={styles.sectionTitle}>
                            Photos<Text style={styles.requiredMark}> *</Text>
                        </Text>
                        {cover ? <Text style={styles.label}>{selectedImages.length} / {MAX_PHOTOS}</Text> : null}
                    </View>

                    {cover ? (
                        <>
                            <Image source={{ uri: cover.uri }} style={styles.cover} accessibilityLabel="Cover photo" />
                            <View style={styles.thumbRow}>
                                {selectedImages.map((img, index) => (
                                    <View key={`${img.uri}-${index}`} style={styles.thumbBox}>
                                        <Image source={{ uri: img.uri }} style={styles.thumbImage} />
                                        <Pressable
                                            style={styles.removeButton}
                                            onPress={() => removeImage(index)}
                                            accessibilityRole="button"
                                            accessibilityLabel={`Remove photo ${index + 1}`}
                                        >
                                            <View style={styles.removeDot}>
                                                <Ionicons name="close" size={14} color="#FFFFFF" />
                                            </View>
                                        </Pressable>
                                    </View>
                                ))}
                                {selectedImages.length < MAX_PHOTOS ? (
                                    <Pressable
                                        style={[styles.thumbBox, styles.dashed]}
                                        onPress={pickImages}
                                        accessibilityRole="button"
                                        accessibilityLabel="Add more photos"
                                    >
                                        <Ionicons name="add" size={28} color={COLORS.accent} />
                                    </Pressable>
                                ) : null}
                            </View>
                        </>
                    ) : (
                        <Pressable style={[styles.emptyPhotos, styles.dashed]} onPress={pickImages} accessibilityRole="button">
                            <Ionicons name="camera-outline" size={36} color={COLORS.accent} />
                            <Text style={styles.emptyTitle}>Add photos</Text>
                            <Text style={styles.emptyHint}>Up to 5 photos. The first one is the cover.</Text>
                        </Pressable>
                    )}
                    <ErrorText>{errors.images}</ErrorText>
                </View>

                <View style={styles.card}>
                    <Field label="Phone" required placeholder="e.g. 03001234567" keyboardType="phone-pad" {...inputProps('phone')} />
                    <View style={styles.field}>
                        <Text style={styles.label}>Status</Text>
                        <View style={styles.chipWrap}>
                            {STATUS_OPTIONS.map((option) => (
                                <Chip
                                    key={option}
                                    label={option}
                                    selected={formData.status === option}
                                    onPress={() => updateField('status', option)}
                                />
                            ))}
                        </View>
                    </View>
                </View>

                <View style={styles.card}>
                    <View style={styles.rowBetween}>
                        <Text style={styles.sectionTitle}>Summary</Text>
                        <Pressable
                            style={styles.editLink}
                            onPress={() => goToStep(0)}
                            accessibilityRole="button"
                            accessibilityLabel="Edit listing"
                        >
                            <Text style={styles.editText}>Edit</Text>
                        </Pressable>
                    </View>
                    <View style={styles.summaryRow}>
                        {cover ? (
                            <Image source={{ uri: cover.uri }} style={styles.summaryImage} />
                        ) : (
                            <View style={[styles.summaryImage, styles.summaryEmpty]}>
                                <Ionicons name="image-outline" size={24} color={COLORS.placeholder} />
                            </View>
                        )}
                        <View style={styles.summaryText}>
                            <Text style={styles.summaryPrice}>{formatPrice(formData.price)}</Text>
                            <Text style={styles.summaryTitle} numberOfLines={2}>{formData.title}</Text>
                            <Text style={styles.emptyHintLeft} numberOfLines={1}>{formData.city}</Text>
                        </View>
                    </View>
                </View>
            </>
        );
    };

    const isLastStep = step === STEPS.length - 1;

    return (
        <View style={[styles.screen, { paddingTop: insets.top }]}>
            <StatusBar style="dark" />

            <View style={styles.header}>
                <Pressable style={styles.backButton} onPress={handleBack} accessibilityRole="button" accessibilityLabel="Go back">
                    <Ionicons name="arrow-back" size={24} color={COLORS.text} />
                </Pressable>
                <Text style={styles.headerTitle} accessibilityRole="header" maxFontSizeMultiplier={1.4}>
                    Post a Property
                </Text>
                <Text style={styles.headerStep} maxFontSizeMultiplier={1.4}>Step {step + 1} of {STEPS.length}</Text>
            </View>
            <View style={styles.progress}>
                {STEPS.map((item, index) => (
                    <View key={item.title} style={[styles.progressPart, index <= step && styles.progressPartActive]} />
                ))}
            </View>

            {/* Disabled when closed: Android otherwise keeps some padding after the keyboard hides */}
            <KeyboardAvoidingView style={styles.flex} behavior="padding" enabled={keyboardOpen}>
                <ScrollView
                    key={step}
                    ref={scrollRef}
                    style={styles.flex}
                    onLayout={handleScrollLayout}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* The form is frozen while it is being posted */}
                    <View ref={contentRef} style={styles.content} collapsable={false} pointerEvents={loading ? 'none' : 'auto'}>
                        <View style={styles.heading}>
                            <Text style={styles.stepTitle} accessibilityRole="header">{STEPS[step].title}</Text>
                            <Text style={styles.stepSubtitle}>{STEPS[step].subtitle}</Text>
                        </View>
                        {step === 0 && renderStepOne()}
                        {step === 1 && renderStepTwo()}
                        {step === 2 && renderStepThree()}
                    </View>
                </ScrollView>

                <View style={[styles.footer, { paddingBottom: keyboardOpen ? 12 : Math.max(insets.bottom, 12) }]}>
                    {submitError ? (
                        <Text style={styles.submitError} numberOfLines={3} accessibilityLiveRegion="polite">
                            {submitError}
                        </Text>
                    ) : null}
                    <View style={styles.footerRow}>
                        {step > 0 ? (
                            <Pressable
                                style={[styles.button, styles.buttonOutline, loading && styles.dimmed]}
                                onPress={handleBack}
                                disabled={loading}
                                accessibilityRole="button"
                            >
                                <Text style={[styles.buttonText, styles.buttonOutlineText]}>Back</Text>
                            </Pressable>
                        ) : null}
                        <Pressable
                            style={[styles.button, styles.buttonSolid]}
                            onPress={handleContinue}
                            disabled={loading}
                            accessibilityRole="button"
                            accessibilityState={{ disabled: loading, busy: loading }}
                        >
                            {loading ? <ActivityIndicator color="#FFFFFF" size="small" /> : null}
                            <Text style={styles.buttonText}>
                                {loading ? progress : isLastStep ? 'Post Property' : 'Continue'}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
};

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: COLORS.background },
    flex: { flex: 1 },

    header: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingLeft: 6, paddingRight: 16 },
    backButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1, marginLeft: 4, fontSize: 18, fontWeight: '700', color: COLORS.text },
    headerStep: { marginLeft: 8, fontSize: 13, color: COLORS.secondary },
    progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingBottom: 4 },
    progressPart: { flex: 1, height: 3, borderRadius: 2, backgroundColor: COLORS.inputBorder },
    progressPartActive: { backgroundColor: COLORS.accent },

    content: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 28, gap: 20 },
    heading: { gap: 6 },
    stepTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text },
    stepSubtitle: { fontSize: 14, color: COLORS.secondary },

    section: { gap: 12 },
    sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
    card: {
        backgroundColor: COLORS.card, borderRadius: 18, borderWidth: 1, borderColor: COLORS.cardBorder,
        padding: 18, gap: 16,
    },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },

    purposeRow: { flexDirection: 'row', gap: 12 },
    purposeCard: { flex: 1, minHeight: 112 },
    typeGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
    typeTile: { width: '48%', minHeight: 92 },
    tile: {
        alignItems: 'center', justifyContent: 'center', gap: 10, padding: 12,
        backgroundColor: COLORS.card, borderRadius: 18, borderWidth: 1, borderColor: COLORS.cardBorder,
    },
    tileText: { fontSize: 14, fontWeight: '600', color: COLORS.text, textAlign: 'center' },
    selected: { backgroundColor: COLORS.accentLight, borderColor: COLORS.accent },
    selectedText: { color: COLORS.accent },

    field: { gap: 8 },
    label: { fontSize: 13, fontWeight: '600', color: COLORS.secondary },
    requiredMark: { color: COLORS.error },
    inputBox: {
        flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 14,
        backgroundColor: COLORS.card, borderRadius: 12, borderWidth: 1, borderColor: COLORS.inputBorder,
    },
    inputBoxFocused: { borderColor: COLORS.accent },
    inputBoxError: { borderColor: COLORS.error },
    inputPrefix: { marginRight: 10, fontSize: 15, fontWeight: '700', color: COLORS.secondary },
    input: { flex: 1, minHeight: 50, padding: 0, fontSize: 15, color: COLORS.text },
    inputMultiline: { height: 118, paddingVertical: 14 },
    hint: { fontSize: 14, fontWeight: '700', color: COLORS.accent },
    errorText: { fontSize: 13, color: COLORS.error },

    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    chip: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
        minHeight: 44, minWidth: 64, paddingHorizontal: 14, paddingVertical: 8,
        backgroundColor: COLORS.card, borderRadius: 999, borderWidth: 1, borderColor: COLORS.inputBorder,
    },
    unitRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    unitChip: { flexGrow: 1, minWidth: 0, paddingHorizontal: 8 },
    chipText: {fontSize: 14, fontWeight: '500', color: COLORS.text },

    stepperCard: { paddingVertical: 6, gap: 0 },
    stepperRow: { flexDirection: 'row', alignItems: 'center', minHeight: 68, gap: 12 },
    divider: { borderTopWidth: 1, borderTopColor: COLORS.cardBorder },
    stepperLabel: { flex: 1, fontSize: 15, color: COLORS.text },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    stepButton: {
        width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: COLORS.inputBorder,
        alignItems: 'center', justifyContent: 'center',
    },
    stepValue: { minWidth: 32, textAlign: 'center', fontSize: 17, fontWeight: '700', color: COLORS.text },
    dimmed: { opacity: 0.4 },

    dashed: {
        borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#B7CDB9',
        alignItems: 'center', justifyContent: 'center',
    },
    emptyPhotos: { minHeight: 200, borderRadius: 14, padding: 20, gap: 8 },
    emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.accent },
    emptyHint: { fontSize: 13, color: COLORS.secondary, textAlign: 'center' },
    emptyHintLeft: { fontSize: 13, color: COLORS.secondary },
    cover: { width: '100%', aspectRatio: 4 / 3, borderRadius: 14, backgroundColor: COLORS.cardBorder },
    thumbRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    thumbBox: { width: 76, height: 76, borderRadius: 12 },
    thumbImage: { width: '100%', height: '100%', borderRadius: 12, backgroundColor: COLORS.cardBorder },
    removeButton: { position: 'absolute', top: 0, right: 0, width: 44, height: 44, alignItems: 'flex-end', padding: 4 },
    removeDot: {
        width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(26, 26, 26, 0.75)',
        alignItems: 'center', justifyContent: 'center',
    },

    editLink: { minWidth: 44, minHeight: 44, marginVertical: -10, alignItems: 'flex-end', justifyContent: 'center' },
    editText: { fontSize: 14, fontWeight: '700', color: COLORS.accent },
    summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    summaryImage: { width: 84, height: 84, borderRadius: 12, backgroundColor: COLORS.cardBorder },
    summaryEmpty: { alignItems: 'center', justifyContent: 'center' },
    summaryText: { flex: 1, gap: 4 },
    summaryPrice: { fontSize: 17, fontWeight: '700', color: COLORS.accent },
    summaryTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text },

    footer: {
        paddingHorizontal: 16, paddingTop: 12, gap: 10,
        backgroundColor: COLORS.card, borderTopWidth: 1, borderTopColor: COLORS.cardBorder,
    },
    footerRow: { flexDirection: 'row', gap: 12 },
    submitError: { fontSize: 13, color: COLORS.error },
    button: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
        minHeight: 52, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10,
    },
    buttonSolid: { flex: 1, backgroundColor: COLORS.accent },
    buttonOutline: { minWidth: 104, borderWidth: 1, borderColor: COLORS.accent },
    buttonText: { flexShrink: 1, fontSize: 16, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
    buttonOutlineText: { color: COLORS.accent },
});

export default ListProperty;
