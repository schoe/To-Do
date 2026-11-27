package com.debugallnight.mytodo.dto;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class DueTimeRequiresDueDateValidator implements ConstraintValidator<DueTimeRequiresDueDate, TodoRequest> {

    @Override
    public boolean isValid(TodoRequest request, ConstraintValidatorContext context) {
        if (request == null || request.dueTime() == null || request.dueDate() != null) {
            return true;
        }
        context.disableDefaultConstraintViolation();
        context.buildConstraintViolationWithTemplate(context.getDefaultConstraintMessageTemplate())
                .addPropertyNode("dueTime")
                .addConstraintViolation();
        return false;
    }
}
