package com.durwankur.trainingcenter.common.enums;

public enum Role {
    SUPER_ADMIN,
    ADMIN,
    STAFF,
    TECHNICIAN,
    TRAINER,
    USER;

    public boolean isAdminOrAbove() { return this == SUPER_ADMIN || this == ADMIN; }
    public boolean isStaffOrAbove() { return isAdminOrAbove() || this == STAFF; }
}
