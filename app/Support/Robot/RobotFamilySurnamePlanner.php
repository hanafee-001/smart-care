<?php

namespace App\Support\Robot;

/** Assign one fictional surname per connected family component. */
final class RobotFamilySurnamePlanner
{
    private array $parent = [];

    /**
     * @param int[] $studentIds
     * @param int[] $guardianIds
     * @param iterable $links Rows with student_id, guardian_id.
     * @return array{students:array<int,string>,guardians:array<int,string>}
     */
    public function assign(array $studentIds, array $guardianIds, iterable $links): array
    {
        foreach ($studentIds as $id) {
            $this->parent['s'.(int) $id] = 's'.(int) $id;
        }
        foreach ($guardianIds as $id) {
            $this->parent['g'.(int) $id] = 'g'.(int) $id;
        }
        foreach ($links as $link) {
            $s = 's'.(int) $link->student_id;
            $g = 'g'.(int) $link->guardian_id;
            if (!isset($this->parent[$s], $this->parent[$g])) {
                throw new \RuntimeException('พบข้อมูล guardian_student ที่ไม่สอดคล้องกับนักเรียนหรือผู้ปกครอง');
            }
            $this->parent[$this->root($g)] = $this->root($s);
        }
        $componentSurname = [];
        $studentNames = [];
        $guardianNames = [];
        foreach ($this->parent as $key => $unused) {
            $root = $this->root($key);
            if (!isset($componentSurname[$root])) {
                $componentSurname[$root] = RobotIdentityMasker::SURNAMES[random_int(0, count(RobotIdentityMasker::SURNAMES) - 1)];
            }
            if ($key[0] === 's') {
                $studentNames[(int) substr($key, 1)] = $componentSurname[$root];
            } else {
                $guardianNames[(int) substr($key, 1)] = $componentSurname[$root];
            }
        }
        return ['students' => $studentNames, 'guardians' => $guardianNames];
    }

    private function root(string $key): string
    {
        if ($this->parent[$key] !== $key) {
            $this->parent[$key] = $this->root($this->parent[$key]);
        }
        return $this->parent[$key];
    }
}
