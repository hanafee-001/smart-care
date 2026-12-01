<?php

namespace App\Support;

class SubjectCode
{
    public static function normalize(?string $value): string
    {
        $normalized = trim((string) $value);

        $normalized = str_replace(
            ['–', '—', '−', '‐', '‑', ' '],
            ['-', '-', '-', '-', '-', ''],
            $normalized
        );

        if (preg_match('/^\d{9}$/', $normalized)) {
            $normalized = substr($normalized, 0, 5)
                . '-'
                . substr($normalized, 5, 4);
        }

        return $normalized;
    }

    public static function isValid(?string $value): bool
    {
        return (bool) preg_match(
            '/^\d{5}-\d{4}$/',
            self::normalize($value)
        );
    }

    public static function parse(?string $value): array
    {
        $subjectCode = self::normalize($value);

        if (! self::isValid($subjectCode)) {
            return [
                'subject_code' => $subjectCode,
                'is_valid' => false,
                'education_level_code' => null,
                'education_level_id' => null,
                'education_level_label' => null,
                'vocational_category_code' => null,
                'vocational_category_label' => null,
                'field_code' => null,
                'subject_prefix' => null,
                'curriculum_group_code' => null,
                'sequence_code' => null,
                'curriculum_section' => null,
                'curriculum_section_label' => null,
                'is_shared_subject' => false,
                'suggested_department_code' => null,
            ];
        }

        $educationLevelCode = substr($subjectCode, 0, 1);
        $vocationalCategoryCode = substr($subjectCode, 1, 2);
        $fieldCode = substr($subjectCode, 3, 2);
        $subjectPrefix = $vocationalCategoryCode . $fieldCode;
        $curriculumGroupCode = substr($subjectCode, 6, 2);
        $sequenceCode = substr($subjectCode, 8, 2);
        $curriculumSection = self::resolveCurriculumSection(
            $subjectPrefix,
            $curriculumGroupCode
        );

        return [
            'subject_code' => $subjectCode,
            'is_valid' => true,
            'education_level_code' => $educationLevelCode,
            'education_level_id' => config(
                "smartcare.subjects.education_levels.{$educationLevelCode}.id"
            ),
            'education_level_label' => config(
                "smartcare.subjects.education_levels.{$educationLevelCode}.label"
            ),
            'vocational_category_code' => $vocationalCategoryCode,
            'vocational_category_label' => config(
                "smartcare.subjects.vocational_categories.{$vocationalCategoryCode}",
                'ไม่พบประเภทวิชา'
            ),
            'field_code' => $fieldCode,
            'subject_prefix' => $subjectPrefix,
            'curriculum_group_code' => $curriculumGroupCode,
            'sequence_code' => $sequenceCode,
            'curriculum_section' => $curriculumSection,
            'curriculum_section_label' => config(
                "smartcare.subjects.curriculum_sections.{$curriculumSection}",
                'ไม่พบหมวดวิชา'
            ),
            'is_shared_subject' => $vocationalCategoryCode === '00',
            'suggested_department_code' => self::suggestedDepartmentCode(
                $subjectCode
            ),
        ];
    }

    public static function curriculumSection(?string $value): ?string
    {
        return self::parse($value)['curriculum_section'];
    }

    public static function isSharedSubject(?string $value): bool
    {
        return self::parse($value)['is_shared_subject'];
    }

    public static function suggestedDepartmentCode(?string $value): string
    {
        $subjectCode = self::normalize($value);

        if (! self::isValid($subjectCode)) {
            return (string) config(
                'smartcare.subjects.fallback_department_code',
                '100'
            );
        }

        $prefix = substr($subjectCode, 1, 4);

        return (string) config(
            "smartcare.subjects.department_code_by_subject_prefix.{$prefix}",
            config('smartcare.subjects.fallback_department_code', '100')
        );
    }

    private static function resolveCurriculumSection(
        string $subjectPrefix,
        string $curriculumGroupCode
    ): ?string {
        if ($subjectPrefix === '0000') {
            $groupNumber = (int) $curriculumGroupCode;

            if ($groupNumber >= 11 && $groupNumber <= 16) {
                return 'core_competency';
            }

            if ($curriculumGroupCode === '20') {
                return 'extracurricular_activity';
            }
        }

        return match (substr($curriculumGroupCode, 0, 1)) {
            '0' => 'vocational_adjustment',
            '1' => 'vocational_foundation',
            '2' => 'vocational_specific',
            '3', '4', '5', '6', '7', '8' => 'vocational_elective',
            default => null,
        };
    }
}
