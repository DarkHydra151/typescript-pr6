// Практична робота №6: TypeScript & Enum 
// Тема: Enum + базова система управління навчальним процесом
// Примiтка: enum Grade я зберіг як у вимозі; інтерфейс з оцінкою назвав GradeRecord, аби уникнути конфлікту назв.


// Статус студента
enum StudentStatus {
  Active = 'Active',
  Academic_Leave = 'Academic_Leave',
  Graduated = 'Graduated',
  Expelled = 'Expelled',
}

// Тип курсу
enum CourseType {
  Mandatory = 'Mandatory',
  Optional = 'Optional',
  Special = 'Special',
}

// Семестр
enum Semester {
  First = 'First',
  Second = 'Second',
}

// Оцінка 
enum Grade {
  Excellent = 5,
  Good = 4,
  Satisfactory = 3,
  Unsatisfactory = 2,
}

// Факультет
enum Faculty {
  Computer_Science = 'Computer_Science',
  Economics = 'Economics',
  Law = 'Law',
  Engineering = 'Engineering',
}

// Интерфейс

// Студент
interface Student {
  id: number;
  fullName: string;
  faculty: Faculty;
  year: number;
  status: StudentStatus;
  enrollmentDate: Date;
  groupNumber: string;
}

// Курс
interface Course {
  id: number;
  name: string;
  type: CourseType;
  credits: number;
  semester: Semester;
  faculty: Faculty;
  maxStudents: number;
}

// Запис оцінки
interface GradeRecord {
  studentId: number;
  courseId: number;
  grade: Grade;
  date: Date;
  semester: Semester;
}

// Клас системи

class UniversityManagementSystem {
  // Зберігання даних у пам'яті
  private students: Student[] = [];
  private courses: Course[] = [];
  private grades: GradeRecord[] = [];

  // Реєстрації: ключ courseId -> Set студентів
  private registrationsByCourse: Map<number, Set<number>> = new Map();

  // Реєстрації студента: ключ studentId -> Set курсів 
  private registrationsByStudent: Map<number, Set<number>> = new Map();

  // Лічильники ID
  private studentIdSeq = 1;
  private courseIdSeq = 1;

  // Доп. методи

  // Пошук студента/уникнення помилки
  private requireStudent(studentId: number): Student {
    const s = this.students.find(st => st.id === studentId);
    if (!s) throw new Error(`Студента з id=${studentId} не знайдено`);
    return s;
  }

  // Пошук курса/уникнення помилки
  private requireCourse(courseId: number): Course {
    const c = this.courses.find(cs => cs.id === courseId);
    if (!c) throw new Error(`Курс з id=${courseId} не знайдено`);
    return c;
  }

  // Перевірка допустимих переходів статусів
  private canTransitionStatus(from: StudentStatus, to: StudentStatus): boolean {
    if (from === to) return true;
    switch (from) {
      case StudentStatus.Active:
        return (
          to === StudentStatus.Academic_Leave ||
          to === StudentStatus.Graduated ||
          to === StudentStatus.Expelled
        );
      case StudentStatus.Academic_Leave:
        return to === StudentStatus.Active || to === StudentStatus.Expelled;
      case StudentStatus.Graduated:
        return false; // випускник не повертається в активні
      case StudentStatus.Expelled:
        return false; // відрахований не повертається
      default:
        return false;
    }
  }

  // Додавання внутрішньої реєстрацію
  private addRegistration(studentId: number, courseId: number): void {
    // до курсу
    if (!this.registrationsByCourse.has(courseId)) {
      this.registrationsByCourse.set(courseId, new Set());
    }
    this.registrationsByCourse.get(courseId)!.add(studentId);

    // до студента
    if (!this.registrationsByStudent.has(studentId)) {
      this.registrationsByStudent.set(studentId, new Set());
    }
    this.registrationsByStudent.get(studentId)!.add(courseId);
  }

  // Перевірка, чи зареєстрований студент на курс
  private isRegistered(studentId: number, courseId: number): boolean {
    const set = this.registrationsByCourse.get(courseId);
    return !!set && set.has(studentId);
    // перевірка через Set
  }

  // К-сть зареєстрованих на курс
  private registeredCount(courseId: number): number {
    return this.registrationsByCourse.get(courseId)?.size ?? 0;
  }

  //Публічні методи за вимогами

  // enrollStudent(student: Omit<Student, "id">): Student додає нового студента з автогенерацією id
  enrollStudent(student: Omit<Student, 'id'>): Student {
    const newStudent: Student = { id: this.studentIdSeq++, ...student };
    this.students.push(newStudent);
    return newStudent;
  }

  // Створення курсу. Сервісний метод для додавання курсів
  createCourse(course: Omit<Course, 'id'>): Course {
    const newCourse: Course = { id: this.courseIdSeq++, ...course };
    this.courses.push(newCourse);
    return newCourse;
  }

  registerForCourse(studentId: number, courseId: number): void {
    const student = this.requireStudent(studentId);
    const course = this.requireCourse(courseId);

    // Перевірка статусу
    if (student.status !== StudentStatus.Active) {
      throw new Error('Реєстрація дозволена лише для активних студентів');
    }

    // Відповідність факультету
    if (student.faculty !== course.faculty) {
      throw new Error('Факультет студента не відповідає факультету курсу');
    }

    // Перевірка дублю
    if (this.isRegistered(studentId, courseId)) {
      throw new Error('Студент вже зареєстрований на цей курс');
    }

    // Перевірка ліміту місць
    if (this.registeredCount(courseId) >= course.maxStudents) {
      throw new Error('Курс заповнений, реєстрація неможлива');
    }

    this.addRegistration(studentId, courseId);
  }

  setGrade(studentId: number, courseId: number, grade: Grade): void {
    const student = this.requireStudent(studentId);
    const course = this.requireCourse(courseId);

    if (!this.isRegistered(studentId, courseId)) {
      throw new Error('Неможливо виставити оцінку: студент не зареєстрований на курс');
    }

    // Статуси, для яких заборонено оцінювання
    if (
      student.status === StudentStatus.Expelled ||
      student.status === StudentStatus.Academic_Leave
    ) {
      throw new Error('Неможливо виставити оцінку студенту не в активному статусі');
    }

    // Додавання запису оцінки
    const rec: GradeRecord = {
      studentId,
      courseId,
      grade,
      date: new Date(),
      semester: course.semester,
    };
    this.grades.push(rec);
  }

  updateStudentStatus(studentId: number, newStatus: StudentStatus): void {
    const student = this.requireStudent(studentId);
    if (!this.canTransitionStatus(student.status, newStatus)) {
      throw new Error(`Заборонений перехід статусу ${student.status} -> ${newStatus}`);
    }
    student.status = newStatus;
    // валідація переходів статусів
  }

  getStudentsByFaculty(faculty: Faculty): Student[] {
    return this.students.filter(s => s.faculty === faculty);
    // Простий фільтр за факультетом
  }

  getStudentGrades(studentId: number): GradeRecord[] {
    this.requireStudent(studentId); // кине помилку, якщо нема
    return this.grades.filter(g => g.studentId === studentId);
    // Повертання історію оцінок
  }

  getAvailableCourses(faculty: Faculty, semester: Semester): Course[] {
    return this.courses.filter(c => {
      const notFull = this.registeredCount(c.id) < c.maxStudents;
      return c.faculty === faculty && c.semester === semester && notFull;
    });
    // Доступні = той самий факультет, семестр та не заповнений
  }

  calculateAverageGrade(studentId: number): number {
    const all = this.getStudentGrades(studentId);
    if (all.length === 0) return 0;
    const sum = all.reduce((acc, r) => acc + r.grade, 0);
    return sum / all.length;
    // Середнє арифметичне
  }

  // ДОДАТКОВО: список відмінників по факультету. Відмінник = середня оцінка >= 4.5
  getExcellentStudentsByFaculty(faculty: Faculty): Student[] {
    const threshold = 4.5;
    return this.getStudentsByFaculty(faculty).filter(s => {
      const avg = this.calculateAverageGrade(s.id);
      return avg >= threshold;
    });
  }
}

// Демо-сценарій

(() => {
  console.log('--- DEMO START ---');

  const ums = new UniversityManagementSystem();

  // Додавання курсiв
  const algo = ums.createCourse({
    name: 'Algorithms',
    type: CourseType.Mandatory,
    credits: 5,
    semester: Semester.First,
    faculty: Faculty.Computer_Science,
    maxStudents: 2,
  });

  const law101 = ums.createCourse({
    name: 'Law Basics',
    type: CourseType.Mandatory,
    credits: 4,
    semester: Semester.First,
    faculty: Faculty.Law,
    maxStudents: 50,
  });

  // Додавання студентів
  const st1 = ums.enrollStudent({
    fullName: 'Іван Петренко',
    faculty: Faculty.Computer_Science,
    year: 1,
    status: StudentStatus.Active,
    enrollmentDate: new Date('2025-09-01'),
    groupNumber: 'CS-11',
  });

  const st2 = ums.enrollStudent({
    fullName: 'Олена Коваль',
    faculty: Faculty.Computer_Science,
    year: 1,
    status: StudentStatus.Active,
    enrollmentDate: new Date('2025-09-01'),
    groupNumber: 'CS-11',
  });

  const st3 = ums.enrollStudent({
    fullName: 'Марія Сидоренко',
    faculty: Faculty.Law,
    year: 1,
    status: StudentStatus.Active,
    enrollmentDate: new Date('2025-09-01'),
    groupNumber: 'LW-11',
  });

  // Реєстрації
  ums.registerForCourse(st1.id, algo.id);
  ums.registerForCourse(st2.id, algo.id);

  // Спроба третього - має впасти, курс заповнено
  try {
    ums.registerForCourse(st3.id, algo.id);
  } catch (e: any) {
    console.log('Очікувана помилка реєстрації:', e.message);
  }

  // Правильна реєстрація для юридичного курсу
  ums.registerForCourse(st3.id, law101.id);

  // Виставлення оцінок
  ums.setGrade(st1.id, algo.id, Grade.Excellent);
  ums.setGrade(st2.id, algo.id, Grade.Good);
  ums.setGrade(st3.id, law101.id, Grade.Good);

  // Середні бали
  console.log('Avg st1:', ums.calculateAverageGrade(st1.id)); // 5
  console.log('Avg st2:', ums.calculateAverageGrade(st2.id)); // 4
  console.log('Avg st3:', ums.calculateAverageGrade(st3.id)); // 4

  // Список відмінників по CS
  const excellentsCS = ums.getExcellentStudentsByFaculty(Faculty.Computer_Science);
  console.log(
    'Відмінники (CS):',
    excellentsCS.map(s => s.fullName)
  );

  // Зміна статусу
  ums.updateStudentStatus(st2.id, StudentStatus.Academic_Leave);

  // Спроба виставити оцінку студенту у академ.відпустці
  try {
    ums.setGrade(st2.id, algo.id, Grade.Excellent);
  } catch (e: any) {
    console.log('Очікувана помилка оцінювання:', e.message);
  }

  // Доступні курси для CS, 1-й семестр
  console.log(
    'Доступні курси CS/First:',
    ums.getAvailableCourses(Faculty.Computer_Science, Semester.First).map(c => c.name)
  );

  console.log('--- DEMO END ---');
})();